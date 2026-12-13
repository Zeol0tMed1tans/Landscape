/**
 * @fileoverview User Profile Avatar & Gender Figure Engine (`user-profile.js`).
 * Renders crisp 48x64 full-body Male & Female pixel-art figures, built-in
 * SVG portrait presets, local image compression/crop, and Profile Editor modal.
 * Zero innerHTML, zero Unicode emojis. Bundled inside `dist/study.js`.
 */
import { clear, el } from './dom.js';
import { isZh, t } from '../core/i18n.js';
import { getStore, getSync } from '../core/env.js';
import { openDialog } from './dialog.js';
import { showToast } from './toast.js';

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Draw crisp 48x64 full-body pixel-art Male or Female figure onto a `<canvas>`.
 * Zero external assets, zero emojis, pure pixel geometry.
 * @param {HTMLCanvasElement | null} canvas
 * @param {'male'|'female'|''} gender
 * @param {number} [tick=0]
 */
export function drawGenderFigureCanvas(canvas, gender = 'male', tick = 0) {
  const ctx = canvas?.getContext?.('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width || 48;
  const H = canvas.height || 64;
  ctx.clearRect(0, 0, W, H);

  const bob = tick % 2 === 1 ? 1 : 0;
  const blink = tick % 11 === 10;
  const ink = '#14151c';
  const skin = '#f5cba7';
  const skinShadow = '#dfb08a';
  const blush = '#eb8c8c';

  // Ground shadow
  px(ctx, 13, 58, 22, 3, 'rgba(0,0,0,0.22)');

  if (gender === 'female') {
    const hair = '#4a2b20';
    const hairHi = '#7a4b38';
    const ribbon = '#dc2626';
    const card = '#b91c1c';
    const cardShade = '#881337';
    const collar = '#f8fafc';
    const skirt = '#1e3a5f';
    const skirtHi = '#2c5282';
    const shoe = '#291d19';

    // Long flowing back hair
    px(ctx, 14, 12 + bob, 20, 22, ink);
    px(ctx, 15, 13 + bob, 18, 20, hair);
    px(ctx, 13, 21 + bob, 3, 13, hair);
    px(ctx, 32, 21 + bob, 3, 13, hair);

    // Crown & bangs + top ribbon
    px(ctx, 16, 6 + bob, 16, 8, ink);
    px(ctx, 17, 7 + bob, 14, 7, hair);
    px(ctx, 19, 8 + bob, 8, 2, hairHi);
    px(ctx, 21, 5 + bob, 6, 3, ribbon);
    px(ctx, 23, 6 + bob, 2, 1, '#fecaca');

    // Face, eyes, rosy cheeks
    px(ctx, 17, 13 + bob, 14, 12, skin);
    px(ctx, 17, 23 + bob, 14, 2, skinShadow);
    px(ctx, 17, 12 + bob, 5, 3, hair);
    px(ctx, 26, 12 + bob, 5, 3, hair);
    if (!blink) {
      px(ctx, 19, 18 + bob, 2, 3, ink);
      px(ctx, 27, 18 + bob, 2, 3, ink);
      px(ctx, 19, 18 + bob, 1, 1, '#ffffff');
      px(ctx, 27, 18 + bob, 1, 1, '#ffffff');
    } else {
      px(ctx, 19, 20 + bob, 2, 1, ink);
      px(ctx, 27, 20 + bob, 2, 1, ink);
    }
    px(ctx, 18, 21 + bob, 2, 1, blush);
    px(ctx, 28, 21 + bob, 2, 1, blush);
    px(ctx, 23, 22 + bob, 2, 1, '#b4535a');

    // Neck & crisp white academy collar + red ribbon tie
    px(ctx, 22, 25 + bob, 4, 2, skinShadow);
    px(ctx, 15, 27 + bob, 18, 12, ink);
    px(ctx, 16, 28 + bob, 16, 10, card);
    px(ctx, 19, 28 + bob, 10, 4, collar);
    px(ctx, 22, 30 + bob, 4, 4, ribbon);
    px(ctx, 16, 36 + bob, 16, 2, cardShade);

    // Arms & hands
    px(ctx, 12, 29 + bob, 3, 9, ink);
    px(ctx, 13, 29 + bob, 2, 7, card);
    px(ctx, 13, 36 + bob, 2, 3, skin);
    px(ctx, 33, 29 + bob, 3, 9, ink);
    px(ctx, 33, 29 + bob, 2, 7, card);
    px(ctx, 33, 36 + bob, 2, 3, skin);

    // Pleated navy skirt
    px(ctx, 14, 38 + bob, 20, 9, ink);
    px(ctx, 15, 39 + bob, 18, 7, skirt);
    for (let p = 17; p <= 29; p += 4) px(ctx, p, 39 + bob, 2, 7, skirtHi);

    // Legs & knee socks + shoes
    px(ctx, 18, 47 + bob, 4, 8, skin);
    px(ctx, 26, 47 + bob, 4, 8, skin);
    px(ctx, 18, 50 + bob, 4, 5, '#f8fafc');
    px(ctx, 26, 50 + bob, 4, 5, '#f8fafc');
    px(ctx, 17, 55, 5, 4, ink);
    px(ctx, 18, 56, 3, 2, shoe);
    px(ctx, 26, 55, 5, 4, ink);
    px(ctx, 27, 56, 3, 2, shoe);
    return;
  }

  // Male scholar figure
  const hair = '#1f2433';
  const hairHi = '#3b4561';
  const coat = '#254b7c';
  const coatShade = '#1a365d';
  const shirt = '#f1f5f9';
  const tie = '#c2410c';
  const pants = '#2d3345';
  const boots = '#271e1a';

  // Swept short pixel hair
  px(ctx, 15, 6 + bob, 18, 9, ink);
  px(ctx, 16, 7 + bob, 16, 8, hair);
  px(ctx, 18, 8 + bob, 9, 2, hairHi);
  px(ctx, 14, 11 + bob, 3, 6, hair);
  px(ctx, 31, 11 + bob, 3, 6, hair);

  // Face & eyes
  px(ctx, 17, 13 + bob, 14, 12, ink);
  px(ctx, 17, 13 + bob, 14, 12, skin);
  px(ctx, 17, 23 + bob, 14, 2, skinShadow);
  px(ctx, 17, 12 + bob, 14, 2, hair);
  px(ctx, 24, 13 + bob, 4, 2, hair);
  if (!blink) {
    px(ctx, 19, 18 + bob, 2, 2, ink);
    px(ctx, 27, 18 + bob, 2, 2, ink);
    px(ctx, 19, 18 + bob, 1, 1, '#ffffff');
    px(ctx, 27, 18 + bob, 1, 1, '#ffffff');
  } else {
    px(ctx, 19, 19 + bob, 2, 1, ink);
    px(ctx, 27, 19 + bob, 2, 1, ink);
  }
  px(ctx, 22, 22 + bob, 4, 1, '#9c5a44');

  // Neck, scholar blazer, shirt V-collar & amber tie
  px(ctx, 22, 25 + bob, 4, 2, skinShadow);
  px(ctx, 14, 27 + bob, 20, 15, ink);
  px(ctx, 15, 28 + bob, 18, 13, coat);
  px(ctx, 20, 28 + bob, 8, 7, shirt);
  px(ctx, 23, 29 + bob, 2, 8, tie);
  px(ctx, 15, 39 + bob, 18, 2, coatShade);

  // Arms & hands
  px(ctx, 11, 28 + bob, 3, 12, ink);
  px(ctx, 12, 29 + bob, 2, 9, coat);
  px(ctx, 12, 38 + bob, 2, 3, skin);
  px(ctx, 34, 28 + bob, 3, 12, ink);
  px(ctx, 34, 29 + bob, 2, 9, coat);
  px(ctx, 34, 38 + bob, 2, 3, skin);

  // Trousers & boots
  px(ctx, 16, 42 + bob, 16, 13, ink);
  px(ctx, 17, 42 + bob, 6, 13, pants);
  px(ctx, 25, 42 + bob, 6, 13, pants);
  px(ctx, 23, 45 + bob, 2, 10, '#14151c');
  px(ctx, 16, 55, 7, 4, ink);
  px(ctx, 17, 56, 5, 2, boots);
  px(ctx, 25, 55, 7, 4, ink);
  px(ctx, 26, 56, 5, 2, boots);
}

const AVATAR_PRESETS = [
  { id: 'male_scholar', gender: 'male', labelEn: 'Scholar', labelZh: '学院男生', bg: '#1e3a5f', hair: '#1f2433', coat: '#254b7c', skin: '#f5cba7' },
  { id: 'male_ember', gender: 'male', labelEn: 'Ranger', labelZh: '林野男生', bg: '#245239', hair: '#4a2b13', coat: '#b57b45', skin: '#e5b887' },
  { id: 'male_night', gender: 'male', labelEn: 'Astronomer', labelZh: '观星男生', bg: '#312e81', hair: '#0f172a', coat: '#6366f1', skin: '#f8d5c2' },
  { id: 'female_academy', gender: 'female', labelEn: 'Academy', labelZh: '学院女生', bg: '#4c1d24', hair: '#4a2b20', coat: '#b91c1c', skin: '#f5cba7' },
  { id: 'female_pine', gender: 'female', labelEn: 'Herbalist', labelZh: '松林女生', bg: '#14532d', hair: '#2c1b12', coat: '#15803d', skin: '#ffe0bd' },
  { id: 'female_plum', gender: 'female', labelEn: 'Archivist', labelZh: '典籍女生', bg: '#3b0764', hair: '#18181b', coat: '#7c3aed', skin: '#f1c27d' }
];

export function buildPresetAvatarDataUrl(presetId) {
  const p = AVATAR_PRESETS.find((x) => x.id === presetId) || AVATAR_PRESETS[0];
  const isFem = p.gender === 'female';
  const hairTail = isFem
    ? `<rect x="4" y="6" width="8" height="7" fill="${p.hair}"/>`
    : '';
  const rib = isFem
    ? `<rect x="7" y="12" width="2" height="2" fill="#f8fafc"/>`
    : `<rect x="7" y="12" width="2" height="3" fill="#eab308"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">`
    + `<rect width="16" height="16" fill="${p.bg}"/>`
    + hairTail
    + `<rect x="4" y="2" width="8" height="4" fill="${p.hair}"/>`
    + `<rect x="5" y="5" width="6" height="5" fill="${p.skin}"/>`
    + `<rect x="6" y="7" width="1" height="1" fill="#14151c"/><rect x="9" y="7" width="1" height="1" fill="#14151c"/>`
    + `<rect x="4" y="11" width="8" height="5" fill="${p.coat}"/>`
    + rib
    + `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Downscale/center-crop an uploaded File to a compact <= 128x128 Data URL safe for Store + Sync.
 * @param {File} file
 * @returns {Promise<string>}
 */
export function compressAvatarImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('no_file'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) return reject(new Error('empty_file'));
      const img = new Image();
      img.onerror = () => resolve(rawUrl.slice(0, 64000));
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = 128;
          c.height = 128;
          const ctx = c.getContext('2d');
          if (!ctx) return resolve(rawUrl);
          const side = Math.min(img.width || 128, img.height || 128);
          const sx = Math.max(0, Math.floor(((img.width || side) - side) / 2));
          const sy = Math.max(0, Math.floor(((img.height || side) - side) / 2));
          ctx.drawImage(img, sx, sy, side, side, 0, 0, 128, 128);
          resolve(c.toDataURL('image/png'));
        } catch (_) {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Open User Profile dialog (Display Name, Gender with Male/Female pixel figures, Custom/Preset Avatar).
 * @param {() => void} [onSaved]
 */
export function openUserProfileModal(onSaved) {
  const store = getStore();
  const s = store?.settings?.() || {};
  const zh = isZh();

  let draftGender = s.userGender === 'female' || s.userGender === 'male' ? s.userGender : '';
  let draftAvatar = typeof s.userAvatar === 'string' && /^data:image\//i.test(s.userAvatar) ? s.userAvatar : '';

  const previewSlot = el('div', {
    className: 'row row--center',
    style: { width: '76px', height: '76px', border: '2px solid var(--px-edge)', background: 'var(--bg-elev)', overflow: 'hidden', flex: '0 0 auto' }
  });
  const nameInp = el('input', {
    type: 'text',
    className: 'input',
    'data-testid': 'profile-name-input',
    value: s.displayName || '',
    placeholder: zh ? '账册署名…' : 'Ledger display name…'
  });

  const renderPreview = () => {
    clear(previewSlot);
    if (draftAvatar) {
      previewSlot.appendChild(el('img', {
        src: draftAvatar,
        alt: 'Avatar preview',
        style: { width: '100%', height: '100%', objectFit: 'cover', imageRendering: 'pixelated' }
      }));
    } else {
      const cvs = el('canvas', { width: 48, height: 64, style: { width: '48px', height: '64px', imageRendering: 'pixelated' } });
      drawGenderFigureCanvas(cvs, draftGender || 'male', 0);
      previewSlot.appendChild(cvs);
    }
  };
  renderPreview();

  const genderHost = el('div', 'row row--wrap');
  const renderGenders = () => {
    clear(genderHost);
    for (const [gId, lbl] of [['male', zh ? '男生' : 'Male'], ['female', zh ? '女生' : 'Female']]) {
      const fig = el('canvas', { width: 48, height: 64, style: { width: '36px', height: '48px', imageRendering: 'pixelated' } });
      drawGenderFigureCanvas(fig, gId, 0);
      genderHost.appendChild(el('button', {
        type: 'button',
        className: `btn btn--xs${draftGender === gId ? ' btn--primary' : ' btn--soft'}`,
        'data-testid': `profile-gender-${gId}`,
        style: { height: 'auto', padding: '6px 10px' },
        onClick: () => {
          draftGender = gId;
          renderGenders();
          renderPreview();
        }
      }, fig, el('span', { text: lbl })));
    }
    genderHost.appendChild(el('button', {
      type: 'button',
      className: `chip${!draftGender ? ' is-active' : ''}`,
      'data-testid': 'profile-gender-none',
      text: zh ? '不指定' : 'Unspecified',
      onClick: () => {
        draftGender = '';
        renderGenders();
        renderPreview();
      }
    }));
  };
  renderGenders();

  const fileInp = el('input', {
    type: 'file',
    accept: 'image/*',
    hidden: true,
    'data-testid': 'profile-avatar-file',
    onChange: async () => {
      const f = fileInp.files?.[0];
      if (!f) return;
      try {
        draftAvatar = await compressAvatarImageFile(f);
        renderPreview();
      } catch (_) {
        showToast(zh ? '无法读取该头像图片。' : 'Could not read that image.', 'warn');
      }
    }
  });

  const presetRow = el('div', 'row row--wrap', ...AVATAR_PRESETS.map((p) => {
    const url = buildPresetAvatarDataUrl(p.id);
    return el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      'data-testid': `profile-preset-${p.id}`,
      style: { padding: '3px 6px', height: 'auto' },
      onClick: () => {
        draftAvatar = url;
        if (!draftGender) draftGender = p.gender;
        renderGenders();
        renderPreview();
      }
    },
    el('img', { src: url, alt: zh ? p.labelZh : p.labelEn, style: { width: '22px', height: '22px', imageRendering: 'pixelated' } }),
    el('span', { text: zh ? p.labelZh : p.labelEn }));
  }));

  const body = el('div', 'stack',
    el('div', 'row',
      previewSlot,
      el('div', { className: 'stack', style: { flex: '1', minWidth: 0 } },
        el('label', 'field',
          el('span', { className: 'field__label', text: zh ? '昵称 / 署名' : 'Display Name' }),
          nameInp
        ),
        el('div', 'row row--wrap',
          fileInp,
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--primary',
            'data-testid': 'profile-avatar-upload',
            text: zh ? '上传头像图片' : 'Upload Photo',
            onClick: () => fileInp.click()
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            'data-testid': 'profile-avatar-reset',
            text: zh ? '使用像素角色形象' : 'Use Pixel Figure',
            onClick: () => {
              draftAvatar = '';
              renderPreview();
            }
          })
        )
      )
    ),
    el('div', 'stack',
      el('span', { className: 'field__label', text: zh ? '选择性别与形象' : 'Gender & Figure' }),
      genderHost
    ),
    el('div', 'stack',
      el('span', { className: 'field__label', text: zh ? '或选择像素头像预设' : 'Or Pick a Pixel Portrait' }),
      presetRow
    )
  );

  return openDialog({
    title: zh ? '个人资料与头像' : 'User Profile & Avatar',
    body,
    size: 'md',
    actions: [
      { label: t('cancel') },
      {
        label: t('save'),
        kind: 'primary',
        submit: true,
        onClick: () => {
          const cleanName = nameInp.value.trim().slice(0, 40);
          store?.setSettings?.({
            displayName: cleanName,
            anonymousAgency: !cleanName && Boolean(store?.settings?.()?.anonymousAgency),
            userGender: draftGender,
            userAvatar: draftAvatar
          });
          getSync()?.now?.();
          showToast(t('toast_saved'), 'ok');
          onSaved?.();
          return true;
        }
      }
    ]
  });
}
