/**
 * @fileoverview Legislative-Bill Data & Privacy Act Card (`settings-privacy-card`).
 * Objective, factual, bilingual EN/ZH disclosure compiled lazily in `dist/study.js`.
 * Zero innerHTML, zero Unicode emojis, zero technical jargon.
 */
import { el } from './dom.js';
import { isZh } from '../core/i18n.js';
import { getStore, getSync } from '../core/env.js';

function clauseRow(label, text) {
  return el('p', { style: { margin: '4px 0' } },
    el('strong', { text: `${label} ` }),
    el('span', { text })
  );
}

function sectionBlock(heading, clauses) {
  return el('div', { className: 'stack', style: { gap: '4px' } },
    el('div', null, el('strong', { text: heading })),
    ...clauses.map(([label, text]) => clauseRow(label, text))
  );
}

/**
 * Render the Data & Privacy Act card directly above About in Settings.
 */
export function renderPrivacyCard() {
  const zh = isZh();
  const syncSt = getSync()?.state?.() || {};
  const paired = Boolean(syncSt.code);
  const e2ee = Boolean(getSync()?.isE2ee?.() || syncSt.e2ee);
  const count = Number(getStore()?.countRecords?.() || 0);

  const statusText = zh
    ? (!paired ? '离线 · 仅保存在本设备' : e2ee ? '同步已开启 · 零知识端到端加密 (E2EE)' : '同步已开启 · 旧版未加密房间')
    : (!paired ? 'Offline / On-Device Only' : e2ee ? 'Sync Active · Zero-Knowledge E2EE' : 'Sync Active · Legacy Unencrypted Room');
  const countText = zh ? `本设备共 ${count} 条记录` : `${count} records on this device`;

  const sec3bZh = e2ee
    ? '在 20 位零知识 E2EE 房间中，记录标题、正文、分类名称与记录 ID 均会在离开本设备前使用 AES-256-GCM 与 HMAC 盲化加密，主密钥与完整配对密钥永不发送给服务器；只有托管主机仍可观察到连接 IP、同步时间戳与密文大小。'
    : '你当前连接的是旧版 12 位配对码房间（服务端记录未加密）；任何持有该房间码的人都可读取和修改房间内容。可在上方点击「升级为零知识 E2EE」开启本机端到端加密。';
  const sec3bEn = e2ee
    ? 'In 20-char Zero-Knowledge E2EE rooms, record contents, titles, collection types, and IDs are AES-256-GCM encrypted and HMAC-blinded on-device before leaving your computer using keys never sent to the server. Network metadata (IP address, request timestamps, and ciphertext sizes) remains observable by the relay host.'
    : 'You are paired to a legacy 12-char room whose server records are unencrypted; anyone with that code can read or modify the room. Click Upgrade to Zero-Knowledge E2EE above to encrypt all records on-device.';

  const sections = zh
    ? [
        [
          '第一条 · 数据的保存位置',
          [
            ['(a) 仅保存在本设备：', '你输入的全部内容——任务、作业、成绩、课程表、笔记、随手悬浮记、闹钟、使用时间记录、本地崩溃诊断记录与你的称呼——均仅保存在当前设备。'],
            ['(b) 防中断备份副本：', '应用会在同一台设备上自动保留几份恢复副本，防止保存过程被意外中断时丢失记录。'],
            ['(c) 无账号与无追踪：', '本应用不设注册登录，不含统计分析、广告或任何后台使用情况上报。']
          ]
        ],
        [
          '第二条 · 内置功能如何处理你的输入',
          [
            ['(a) 快速输入栏与自动归类：', '识别日期、时间、预计耗时并整理智能标签均通过随应用打包的文件在本设备完成。你输入的文字不会发送到外部。'],
            ['(b) 课表图片与 PDF 导入：', '识别课表图片和 PDF 文件全部在本设备运行。你的文件不会被上传。'],
            ['(c) 字体、图标与声音：', '全部界面图形、字体及提示音效均随应用内置打包，不从外部网站加载。']
          ]
        ],
        [
          '第三条 · 唯一例外：你主动开启的同步功能',
          [
            ['(a) 默认关闭：', '除非你在上方「同步与备份」中主动生成或输入配对码，否则没有任何数据会离开这台设备。'],
            ['(b) 开启后的透明说明：', sec3bZh],
            ['(c) 停止与清除：', '你可随时点击上方「断开配对」停止向外发送更新。点击「重置本地数据」仅清除当前设备记录，不会删除已配对的其他设备或同步房间里的已有副本。']
          ]
        ],
        [
          '第四条 · 如何亲自验证',
          [
            ['(1) 断开网络测试：', '关闭 Wi-Fi 或打开飞行模式。照常添加任务、使用快速输入栏、写笔记、导入 PDF 或文本课表并重新打开应用。所有功能仍会正常运行且数据完好保留。'],
            ['(2) 查看实时网络请求：', '右键点击页面 ->「检查」->「Network（网络）」标签页。在未配对同步时输入任务与笔记，观察请求列表：不会有任何包含你文字内容的对外请求发出。'],
            ['(3) 导出并检查个人文件：', '点击上方「同步与备份」中的「导出 JSON」，即可下载并直接查看当前保存在本设备上的每一条明文记录。']
          ]
        ]
      ]
    : [
        [
          'SECTION 1. WHERE YOUR DATA IS STORED',
          [
            ['(a) On This Device Only:', 'Everything typed or recorded—tasks, homework, grades, class schedule, notes, instant notes, alarms, usage times, diagnostic crash logs, and display name—is saved only on this device.'],
            ['(b) Crash Safety Copies:', 'The app keeps automatic backup copies on this same device to recover your records if a save is interrupted.'],
            ['(c) No Accounts or Tracking:', 'No sign-up, no analytics, no ads, and no background usage reports exist in this app.']
          ]
        ],
        [
          'SECTION 2. HOW BUILT-IN FEATURES PROCESS YOUR INPUT',
          [
            ['(a) Quick Bar & Sorting:', 'Reading dates, times, durations, and sorting tags happens completely inside this device using files packed into the app. Nothing typed is sent out.'],
            ['(b) Schedule Photo & PDF Import:', 'Reading schedule photos and PDFs happens on this device. Your files are never uploaded.'],
            ['(c) Fonts, Icons & Audio:', 'All visuals, fonts, and sounds are stored inside the app rather than loaded from outside websites.']
          ]
        ],
        [
          'SECTION 3. THE ONLY EXCEPTION — OPTIONAL SYNC',
          [
            ['(a) Off by Default:', 'Zero data leaves this device unless you explicitly create or enter a Pairing Code in Sync & Backup above.'],
            ['(b) Plain Disclosure When Enabled:', sec3bEn],
            ['(c) Stopping & Deleting:', 'Click Disconnect above at any time to stop sending updates. Using Reset local data clears this device only; it does not wipe copies already on other paired devices or the sync room.']
          ]
        ],
        [
          'SECTION 4. HOW TO VERIFY THIS YOURSELF',
          [
            ['(1) Turn Off Your Internet:', 'Switch off Wi-Fi or turn on Airplane Mode. Add tasks, type in the quick bar, write notes, import a PDF or text schedule file, and reopen the app. Everything will still work and stay saved.'],
            ['(2) Watch Live Network Activity:', 'Right-click this page -> Inspect -> Network tab. While Sync is disconnected, type tasks and notes and watch the list: zero outgoing messages will be sent with your text.'],
            ['(3) Inspect Your Own File:', 'Click Export JSON in Sync & Backup above to download a plain readable file of every record currently stored on this device.']
          ]
        ]
      ];

  const subtitle = zh
    ? '关于 Bridgewater 如何处理你所输入的每一个字的实情说明。'
    : 'Factual statement of how Bridgewater handles every word entered.';

  return el('div', { className: 'card', 'data-testid': 'settings-privacy-card' },
    el('div', 'card__head',
      el('div', 'card__title', el('span', { text: zh ? '数据与隐私法案' : 'Data & Privacy Act' })),
      el('span', { className: `chip${paired ? ' is-active' : ''}`, 'data-testid': 'privacy-live-badge', text: statusText })
    ),
    el('div', {
      className: 'card__body stack',
      style: {
        fontFamily: 'var(--font-note)',
        lineHeight: '1.6',
        fontSize: '13.5px',
        WebkitFontSmoothing: 'antialiased'
      }
    },
    el('div', { className: 'row row--between row--wrap', 'data-testid': 'privacy-live-status' },
      el('span', { className: 'cmdk__meta', text: subtitle }),
      el('span', { className: 'chip mono', text: `${zh ? '当前状态' : 'Current Mode'}: ${statusText} · ${countText}` })
    ),
    ...sections.map(([heading, clauses]) => sectionBlock(heading, clauses))
    )
  );
}
