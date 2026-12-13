/**
 * @fileoverview Zero-Knowledge End-to-End Encryption (WebCrypto only, 0 external deps).
 * HKDF-SHA-256 splits the 100-bit CSPRNG secret (plus optional PBKDF2 passphrase) into:
 *   1) roomAuthCode (relay routing identifier, sent to server)
 *   2) masterEncKey (non-extractable AES-256-GCM key, never leaves device)
 *   3) metaHmacKey  (non-extractable HMAC-SHA-256 key for collection+id blinding)
 */
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
const TE = new TextEncoder();
const TD = new TextDecoder();

export const E2EE_SECRET_RE = /^[a-z2-7]{4}(?:-[a-z2-7]{4}){4}$/;

export function isE2eeSecret(code) {
  return E2EE_SECRET_RE.test(String(code || '').trim().toLowerCase());
}

export function generateE2eeSecret() {
  const bytes = new Uint8Array(20);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 20; i++) {
    if (i && i % 4 === 0) out += '-';
    out += B32[bytes[i] & 31];
  }
  return out;
}

function toB32(u8) {
  let bits = 0;
  let val = 0;
  let out = '';
  for (let i = 0; i < u8.length; i++) {
    val = (val << 8) | u8[i];
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += B32[(val >>> bits) & 31];
    }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}

function toHex(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i++) s += u8[i].toString(16).padStart(2, '0');
  return s;
}

export function b64uEncode(u8) {
  const arr = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
  let bin = '';
  for (let i = 0; i < arr.length; i += 0x8000) {
    bin += String.fromCharCode(...arr.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64uDecode(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function getSubtle() {
  const sub = globalThis.crypto?.subtle;
  if (!sub) throw new Error('WebCrypto subtle API unavailable');
  return sub;
}

async function hmacHex(key, msg) {
  const sig = await getSubtle().sign('HMAC', key, TE.encode(msg));
  return toHex(sig);
}

export async function blindRecordId(metaHmacKey, collection, id) {
  const hex = await hmacHex(metaHmacKey, `${String(collection)}\0${String(id)}`);
  return hex.slice(0, 40);
}

export async function deriveRoomKeys(secret, passphrase = '', deviceId = '') {
  const subtle = getSubtle();
  const cleanSecret = String(secret || '').trim().toLowerCase();
  const cleanPass = String(passphrase || '');
  let ikmBytes = TE.encode(cleanSecret);

  if (cleanPass) {
    const pbkKey = await subtle.importKey('raw', TE.encode(cleanPass), 'PBKDF2', false, ['deriveBits']);
    const bits = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: TE.encode(`landscape-e2ee-v1-pbkdf2:${cleanSecret}`),
        iterations: 210000
      },
      pbkKey,
      256
    );
    ikmBytes = new Uint8Array(bits);
  }

  const baseKey = await subtle.importKey('raw', ikmBytes, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const salt = TE.encode('landscape-e2ee-v1');

  const [authBits, masterEncKey, metaHmacKey] = await Promise.all([
    subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('relay-room-auth') }, baseKey, 128),
    subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('aes-256-gcm-record') },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    ),
    subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('hmac-sha256-record-id') },
      baseKey,
      { name: 'HMAC', hash: 'SHA-256', length: 256 },
      false,
      ['sign', 'verify']
    )
  ]);

  const roomAuthCode = `zk1-${toB32(new Uint8Array(authBits)).slice(0, 20)}`;
  const blindedDeviceTag = `dev-${(await hmacHex(metaHmacKey, `dev\0${String(deviceId || '')}`)).slice(0, 12)}`;

  return {
    secret: cleanSecret,
    hasPassphrase: Boolean(cleanPass),
    roomAuthCode,
    masterEncKey,
    metaHmacKey,
    blindedDeviceTag
  };
}

export async function encryptRow(keys, row) {
  const rev = Number(row.rev || 0);
  const deleted = Boolean(row.deleted);
  const blindedId = await blindRecordId(keys.metaHmacKey, row.collection, row.record_id);
  const aad = TE.encode(`e2ee_v1|${blindedId}|${rev}|${deleted ? 1 : 0}`);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const pt = TE.encode(JSON.stringify({ c: row.collection, id: row.record_id, payload: row.payload || {} }));
  const ctBuf = await getSubtle().encrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, keys.masterEncKey, pt);
  return {
    collection: 'e2ee_v1',
    record_id: blindedId,
    rev,
    device: keys.blindedDeviceTag,
    deleted,
    payload: {
      _zk: 1,
      iv: b64uEncode(iv),
      ct: b64uEncode(new Uint8Array(ctBuf))
    }
  };
}

export async function decryptRow(keys, wireRow) {
  if (!wireRow || wireRow.collection !== 'e2ee_v1' || !wireRow.payload || wireRow.payload._zk !== 1) {
    throw new Error('e2ee_invalid_envelope');
  }
  const rev = Number(wireRow.rev || 0);
  const deleted = Boolean(wireRow.deleted);
  const aad = TE.encode(`e2ee_v1|${String(wireRow.record_id)}|${rev}|${deleted ? 1 : 0}`);
  const iv = b64uDecode(wireRow.payload.iv);
  const ct = b64uDecode(wireRow.payload.ct);
  const ptBuf = await getSubtle().decrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, keys.masterEncKey, ct);
  const inner = JSON.parse(TD.decode(ptBuf));
  if (!inner || typeof inner.c !== 'string' || typeof inner.id !== 'string') {
    throw new Error('e2ee_malformed_inner');
  }
  const expectedId = await blindRecordId(keys.metaHmacKey, inner.c, inner.id);
  if (expectedId !== wireRow.record_id) {
    throw new Error('e2ee_record_id_mismatch');
  }
  return {
    collection: inner.c,
    record_id: inner.id,
    rev,
    deleted,
    device: wireRow.device || '',
    payload: inner.payload && typeof inner.payload === 'object' ? inner.payload : {}
  };
}

export async function encryptFileBuffer(keys, arrayBuf, meta = {}) {
  const bytes = arrayBuf instanceof Uint8Array ? arrayBuf : new Uint8Array(arrayBuf);
  const metaJson = TE.encode(JSON.stringify({ name: String(meta.name || 'file'), type: String(meta.type || 'application/octet-stream') }));
  const plain = new Uint8Array(4 + metaJson.length + bytes.length);
  new DataView(plain.buffer).setUint32(0, metaJson.length, false);
  plain.set(metaJson, 4);
  plain.set(bytes, 4 + metaJson.length);

  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const ct = new Uint8Array(await getSubtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: TE.encode('e2ee_file_v1'), tagLength: 128 },
    keys.masterEncKey,
    plain
  ));
  const out = new Uint8Array(16 + ct.length);
  out.set([0x4c, 0x5a, 0x4b, 0x31], 0); // LZK1
  out.set(iv, 4);
  out.set(ct, 16);
  return out;
}

export async function decryptFileBuffer(keys, packedBuf) {
  const u8 = packedBuf instanceof Uint8Array ? packedBuf : new Uint8Array(packedBuf);
  if (u8.length < 24 || u8[0] !== 0x4c || u8[1] !== 0x5a || u8[2] !== 0x4b || u8[3] !== 0x31) {
    throw new Error('e2ee_invalid_file_header');
  }
  const iv = u8.subarray(4, 16);
  const ct = u8.subarray(16);
  const plain = new Uint8Array(await getSubtle().decrypt(
    { name: 'AES-GCM', iv, additionalData: TE.encode('e2ee_file_v1'), tagLength: 128 },
    keys.masterEncKey,
    ct
  ));
  const metaLen = new DataView(plain.buffer, plain.byteOffset, 4).getUint32(0, false);
  if (4 + metaLen > plain.length) throw new Error('e2ee_corrupt_file_meta');
  const meta = JSON.parse(TD.decode(plain.subarray(4, 4 + metaLen)));
  return { meta, bytes: plain.slice(4 + metaLen) };
}
