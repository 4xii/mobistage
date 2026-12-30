import type { LayoutDirection } from 'mobistage';

export type LocaleId = 'zh-CN' | 'en' | 'ar';

export interface LocaleOption {
  id: LocaleId;
  nativeName: string;
  defaultDir: LayoutDirection;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { id: 'zh-CN', nativeName: '简体中文', defaultDir: 'ltr' },
  { id: 'en', nativeName: 'English', defaultDir: 'ltr' },
  { id: 'ar', nativeName: 'العربية', defaultDir: 'rtl' },
];

export interface StudioStrings {
  deviceSelector: string;
  finish: string;
  mediaTooltip: string;
  mediaTitle: string;
  dropTitle: string;
  dropSub: string;
  aspectFit: string;
  fitCover: string;
  fitContain: string;
  liveUrl: string;
  urlPlaceholder: string;
  loadUrl: string;
  orbit3dMode: string;
  interactWebMode: string;
  builtInScreens: string;
  screenHome: string;
  screenSettings: string;
  screenShowcase: string;
  screenMetrics: string;
  coverScreen: string;
  replaceCover: string;
  customCover: string;
  syncMain: string;

  switcherTooltip: string;
  keyboardTooltip: string;
  systemTooltip: string;
  systemTitle: string;
  statusBar: string;
  statusAuto: string;
  statusLight: string;
  statusDark: string;
  statusHidden: string;
  dynamicIsland: string;
  islandIdle: string;
  islandCompact: string;
  islandMinimal: string;
  islandExpanded: string;
  actMusic: string;
  actTimer: string;
  actDelivery: string;
  actCall: string;
  lockScreen: string;
  duoBarEdge: string;
  edgeTrailing: string;
  edgeLeading: string;
  duoOpticalTransition: string;

  auditTooltip: string;
  auditTitle: string;
  auditBars: string;
  auditFoldRegion: string;
  auditInnerCamera: string;

  view3dTooltip: string;
  viewFrontTooltip: string;
  resetView: string;

  langTooltip: string;
  langTitle: string;
  language: string;
  layoutDirection: string;
  dirLtr: string;
  dirRtl: string;

  stageTooltip: string;
  stageTitle: string;
  stageLight: string;
  stageDark: string;
  stageClear: string;
  stageShadow: string;

  snapshotTooltip: string;
  shareTooltip: string;
  codeTooltip: string;
  codeTitle: string;
  copy: string;
  copied: string;

  poseClosed: string;
  poseBook: string;
  poseUnfolded: string;
  posePortrait: string;
  poseTabletop: string;
  poseTent: string;
  morePoses: string;
  foldAnimate: string;
  unfoldAnimate: string;

  dropStagePrompt: string;
  toastLoaded: string;
  toastLoadedCover: string;
  toastSnapshot: string;
  toastShareCopied: string;
  toastShareLocalMedia: string;
  toastSwitcherOn: string;
  toastSwitcherOff: string;
  appPreviewTitle: string;
}

export const STRINGS: Record<LocaleId, StudioStrings> = {
  'zh-CN': {
    deviceSelector: '切换机型与配色',
    finish: '机身配色',
    mediaTooltip: '导入页面或素材',
    mediaTitle: '预览内容',
    dropTitle: '拖拽图片或视频到此处',
    dropSub: 'PNG / JPG / WebP / MP4 / WebM',
    aspectFit: '画面填充',
    fitCover: '铺满',
    fitContain: '完整显示',
    liveUrl: '实时网页地址',
    urlPlaceholder: 'https://your-app.com',
    loadUrl: '加载',
    orbit3dMode: '旋转机身',
    interactWebMode: '操作网页',
    builtInScreens: '内置示例屏',
    screenHome: '主屏幕',
    screenSettings: '系统设置',
    screenShowcase: '暗色展示',
    screenMetrics: '数据看板',
    coverScreen: '折叠外屏素材',
    replaceCover: '替换外屏素材',
    customCover: '独立设置外屏',
    syncMain: '同步主屏',

    switcherTooltip: '多任务视图',
    keyboardTooltip: '系统软键盘',
    systemTooltip: '系统栏与显示状态',
    systemTitle: '系统状态',
    statusBar: '顶部状态栏',
    statusAuto: '自动',
    statusLight: '白色',
    statusDark: '黑色',
    statusHidden: '隐藏',
    dynamicIsland: '灵动岛',
    islandIdle: '默认',
    islandCompact: '紧凑',
    islandMinimal: '双岛',
    islandExpanded: '展开',
    actMusic: '音乐',
    actTimer: '计时',
    actDelivery: '配送',
    actCall: '通话',
    lockScreen: '锁屏界面',
    duoBarEdge: 'Duo 垂直栏位置',
    edgeTrailing: '末端',
    edgeLeading: '首端',
    duoOpticalTransition: '折叠液态玻璃渐变',

    auditTooltip: 'HIG 适配检查',
    auditTitle: 'HIG 适配检查',
    auditBars: '安全区与系统栏',
    auditFoldRegion: '折叠中缝保留区',
    auditInnerCamera: '屏下前摄区域',

    view3dTooltip: '3D 视角',
    viewFrontTooltip: '正视角度',
    resetView: '重置视角',

    langTooltip: '语言与方向',
    langTitle: '语言与方向',
    language: '界面语言',
    layoutDirection: '布局方向',
    dirLtr: 'LTR',
    dirRtl: 'RTL',

    stageTooltip: '舞台背景',
    stageTitle: '舞台环境',
    stageLight: '浅色影棚',
    stageDark: '深色影棚',
    stageClear: '透明背景',
    stageShadow: '地面投影',

    snapshotTooltip: '导出 PNG 截图',
    shareTooltip: '复制分享链接',
    codeTooltip: '嵌入代码',
    codeTitle: '嵌入预览组件',
    copy: '复制',
    copied: '已复制',

    poseClosed: '折叠外屏',
    poseBook: '书本半折',
    poseUnfolded: '展开横屏',
    posePortrait: '展开竖屏',
    poseTabletop: '桌面悬停',
    poseTent: '帐篷立放',
    morePoses: '更多姿态',
    foldAnimate: '合上',
    unfoldAnimate: '展开',

    dropStagePrompt: '松开鼠标，立即投屏到',
    toastLoaded: '已载入预览素材',
    toastLoadedCover: '已载入外屏素材',
    toastSnapshot: '已导出高清 PNG 截图',
    toastShareCopied: '已复制分享链接',
    toastShareLocalMedia: '已复制链接（本地素材无法随链接分享）',
    toastSwitcherOn: '多任务卡片视图',
    toastSwitcherOff: '返回应用视图',
    appPreviewTitle: '当前预览',
  },
  en: {
    deviceSelector: 'Switch device and finish',
    finish: 'Finish',
    mediaTooltip: 'Import screen content',
    mediaTitle: 'Screen content',
    dropTitle: 'Drop image or video here',
    dropSub: 'PNG, JPG, WebP, MP4, WebM',
    aspectFit: 'Aspect fit',
    fitCover: 'Fill',
    fitContain: 'Fit',
    liveUrl: 'Live web URL',
    urlPlaceholder: 'https://your-app.com',
    loadUrl: 'Load',
    orbit3dMode: 'Orbit device',
    interactWebMode: 'Interact web',
    builtInScreens: 'Built-in screens',
    screenHome: 'Home',
    screenSettings: 'Settings',
    screenShowcase: 'Showcase',
    screenMetrics: 'Overview',
    coverScreen: 'Outer cover display',
    replaceCover: 'Replace cover',
    customCover: 'Custom cover',
    syncMain: 'Sync main',

    switcherTooltip: 'App Switcher',
    keyboardTooltip: 'Soft keyboard',
    systemTooltip: 'System UI and display states',
    systemTitle: 'System states',
    statusBar: 'Status bar',
    statusAuto: 'Auto',
    statusLight: 'Light',
    statusDark: 'Dark',
    statusHidden: 'Off',
    dynamicIsland: 'Dynamic Island',
    islandIdle: 'Idle',
    islandCompact: 'Compact',
    islandMinimal: 'Dual',
    islandExpanded: 'Expanded',
    actMusic: 'Music',
    actTimer: 'Timer',
    actDelivery: 'Delivery',
    actCall: 'Call',
    lockScreen: 'Lock screen',
    duoBarEdge: 'Duo vertical bar edge',
    edgeTrailing: 'Trailing',
    edgeLeading: 'Leading',
    duoOpticalTransition: 'Optical fold transition',

    auditTooltip: 'Apple HIG guides',
    auditTitle: 'Apple HIG guides',
    auditBars: 'Safe area & bars',
    auditFoldRegion: 'Fold division region',
    auditInnerCamera: 'Under-display camera',

    view3dTooltip: '3D view',
    viewFrontTooltip: 'Front view',
    resetView: 'Reset camera',

    langTooltip: 'Language & direction',
    langTitle: 'Language & direction',
    language: 'Language',
    layoutDirection: 'Layout direction',
    dirLtr: 'LTR',
    dirRtl: 'RTL',

    stageTooltip: 'Stage backdrop',
    stageTitle: 'Stage',
    stageLight: 'Light studio',
    stageDark: 'Dark studio',
    stageClear: 'Transparent',
    stageShadow: 'Floor shadow',

    snapshotTooltip: 'Export PNG snapshot',
    shareTooltip: 'Copy share link',
    codeTooltip: 'Embed code',
    codeTitle: 'Embed preview component',
    copy: 'Copy',
    copied: 'Copied',

    poseClosed: 'Closed',
    poseBook: 'Book',
    poseUnfolded: 'Unfolded',
    posePortrait: 'Portrait',
    poseTabletop: 'Tabletop',
    poseTent: 'Tent',
    morePoses: 'More poses',
    foldAnimate: 'Close',
    unfoldAnimate: 'Open',

    dropStagePrompt: 'Drop to preview on',
    toastLoaded: 'Loaded preview media',
    toastLoadedCover: 'Loaded cover media',
    toastSnapshot: 'Saved PNG snapshot',
    toastShareCopied: 'Share link copied',
    toastShareLocalMedia: 'Link copied (local media cannot be shared)',
    toastSwitcherOn: 'App Switcher',
    toastSwitcherOff: 'App view',
    appPreviewTitle: 'Preview',
  },
  ar: {
    deviceSelector: 'تغيير الجهاز واللون',
    finish: 'اللون',
    mediaTooltip: 'استيراد محتوى الشاشة',
    mediaTitle: 'محتوى الشاشة',
    dropTitle: 'اسحب صورة أو فيديو هنا',
    dropSub: 'PNG و JPG و WebP و MP4 و WebM',
    aspectFit: 'ملاءمة العرض',
    fitCover: 'ملء',
    fitContain: 'احتواء',
    liveUrl: 'رابط ويب مباشر',
    urlPlaceholder: 'https://your-app.com',
    loadUrl: 'تحميل',
    orbit3dMode: 'تدوير الجهاز',
    interactWebMode: 'تفاعل الويب',
    builtInScreens: 'شاشات مدمجة',
    screenHome: 'الرئيسية',
    screenSettings: 'الإعدادات',
    screenShowcase: 'عرض داكن',
    screenMetrics: 'نظرة عامة',
    coverScreen: 'الشاشة الخارجية',
    replaceCover: 'تغيير الخارجية',
    customCover: 'تخصيص الخارجية',
    syncMain: 'مزامنة الرئيسية',

    switcherTooltip: 'مبدّل التطبيقات',
    keyboardTooltip: 'لوحة المفاتيح',
    systemTooltip: 'حالات النظام والشاشة',
    systemTitle: 'حالات النظام',
    statusBar: 'شريط الحالة',
    statusAuto: 'تلقائي',
    statusLight: 'فاتح',
    statusDark: 'داكن',
    statusHidden: 'إخفاء',
    dynamicIsland: 'الجزيرة التفاعلية',
    islandIdle: 'افتراضي',
    islandCompact: 'مدمج',
    islandMinimal: 'مزدوج',
    islandExpanded: 'موسّع',
    actMusic: 'موسيقى',
    actTimer: 'مؤقت',
    actDelivery: 'توصيل',
    actCall: 'مكالمة',
    lockScreen: 'شاشة القفل',
    duoBarEdge: 'حافة الشريط العمودي',
    edgeTrailing: 'النهاية',
    edgeLeading: 'البداية',
    duoOpticalTransition: 'تدرج الطي البصري',

    auditTooltip: 'فحص Apple HIG',
    auditTitle: 'فحص Apple HIG',
    auditBars: 'المنطقة الآمنة والأشرطة',
    auditFoldRegion: 'منطقة الطي الوسطى',
    auditInnerCamera: 'الكاميرا تحت الشاشة',

    view3dTooltip: 'منظور ثلاثي الأبعاد',
    viewFrontTooltip: 'منظور أمامي',
    resetView: 'إعادة ضبط المنظور',

    langTooltip: 'اللغة والاتجاه',
    langTitle: 'اللغة والاتجاه',
    language: 'اللغة',
    layoutDirection: 'اتجاه التخطيط',
    dirLtr: 'LTR',
    dirRtl: 'RTL',

    stageTooltip: 'خلفية العرض',
    stageTitle: 'خلفية العرض',
    stageLight: 'استوديو فاتح',
    stageDark: 'استوديو داكن',
    stageClear: 'شفاف',
    stageShadow: 'ظل الأرضية',

    snapshotTooltip: 'حفظ لقطة PNG',
    shareTooltip: 'نسخ رابط المشاركة',
    codeTooltip: 'كود التضمين',
    codeTitle: 'تضمين المكوّن',
    copy: 'نسخ',
    copied: 'تم النسخ',

    poseClosed: 'مغلق',
    poseBook: 'كتاب',
    poseUnfolded: 'مفتوح',
    posePortrait: 'عمودي',
    poseTabletop: 'طاولة',
    poseTent: 'خيمة',
    morePoses: 'أوضاع أخرى',
    foldAnimate: 'إغلاق',
    unfoldAnimate: 'فتح',

    dropStagePrompt: 'أفلت للمعاينة على',
    toastLoaded: 'تم تحميل المحتوى',
    toastLoadedCover: 'تم تحميل محتوى الشاشة الخارجية',
    toastSnapshot: 'تم حفظ لقطة PNG',
    toastShareCopied: 'تم نسخ رابط المشاركة',
    toastShareLocalMedia: 'تم نسخ الرابط (لا يمكن مشاركة الوسائط المحلية)',
    toastSwitcherOn: 'مبدّل التطبيقات',
    toastSwitcherOff: 'عرض التطبيق',
    appPreviewTitle: 'معاينة',
  },
};
