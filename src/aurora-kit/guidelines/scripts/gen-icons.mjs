// 一次性生成工具：从 lucide-react（仅作数据源，开发期临时安装）提取路径，生成 src/aurora-kit/ds/icons.tsx
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const L = '/workspaces/default/code/node_modules/lucide-react/dist/esm/'
const idx = readFileSync(L + 'lucide-react.mjs', 'utf8')

const CATS = {
  通用操作: 'Search Plus Minus X Check Pencil PencilLine Trash2 Copy Download Upload Share2 Link ExternalLink ListFilter SlidersHorizontal Settings MoreHorizontal MoreVertical RefreshCw RotateCcw Undo2 Redo2 Save Star Heart Bookmark Pin Lock Unlock Eye EyeOff Maximize2 Minimize2 ZoomIn ZoomOut Plug Power',
  导航方向: 'ChevronLeft ChevronRight ChevronUp ChevronDown ChevronsLeft ChevronsRight ArrowLeft ArrowRight ArrowUp ArrowDown ArrowUpDown ArrowRightCircle Menu Home LayoutGrid LayoutDashboard LayoutList PanelLeft Compass LogIn LogOut CornerDownLeft',
  文件数据: 'File FileText FileVideo FileImage FileAudio FileCode Folder FolderOpen FolderPlus FolderTree Archive Cloud CloudUpload CloudDownload Database HardDrive Server Package Inbox Paperclip Table2 Files',
  用户权限: 'User Users UserPlus UserCheck UserCog Shield ShieldCheck Key Fingerprint Building2 Crown Contact',
  沟通通知: 'Bell BellRing Mail MessageSquare MessageCircle MessagesSquare Send AtSign Phone Megaphone',
  媒体视频: 'Play Pause Square SkipBack SkipForward Rewind FastForward Volume2 VolumeX Mic MicOff Video VideoOff Camera Film Clapperboard Image Images Music Music2 Headphones Radio Tv MonitorPlay Subtitles Captions Scissors Crop Aperture Focus Repeat Shuffle ListVideo AudioLines AudioWaveform SquarePlay Projector RectangleHorizontal RectangleVertical',
  AI智能: 'Sparkles Sparkle Wand2 WandSparkles Bot BrainCircuit Brain Cpu Zap Atom Lightbulb ScanFace Workflow GitBranch GitMerge Network Boxes Shapes Cable BoxSelect Orbit',
  编辑创作: 'Type Bold Italic Underline AlignLeft AlignCenter Palette Pipette Brush PenTool Eraser Ruler Move Grid3x3 Frame Hand MousePointer2 MousePointerClick TextCursorInput Code Layers Square Group Ungroup Spline',
  状态反馈: 'Info CircleAlert AlertTriangle CheckCircle2 XCircle HelpCircle Loader2 Clock History CalendarDays Activity Timer Hourglass CircleDashed Ban',
  商业设备: 'CreditCard Wallet Coins Gem ShoppingCart Tag Receipt Gift TrendingUp TrendingDown BarChart3 PieChart LineChart Gauge Globe Languages Moon Sun Monitor Smartphone Tablet Laptop',
}
const ZH = {"Activity": "活动脉搏", "AlertTriangle": "警告", "AlignCenter": "居中对齐", "AlignLeft": "左对齐", "Aperture": "光圈", "Archive": "归档", "ArrowDown": "向下箭头", "ArrowLeft": "向左箭头", "ArrowRight": "向右箭头", "ArrowRightCircle": "圆形右箭头", "ArrowUp": "向上箭头", "ArrowUpDown": "排序", "AtSign": "提及 @", "Atom": "原子", "AudioLines": "音频线", "AudioWaveform": "音频波形", "Ban": "禁止", "BarChart3": "柱状图", "Bell": "通知", "BellRing": "通知响铃", "Bold": "加粗", "Bookmark": "书签", "Bot": "机器人", "BoxSelect": "框选", "Boxes": "模块组", "Brain": "大脑", "BrainCircuit": "AI 大脑", "Brush": "画笔", "Building2": "企业", "Cable": "连线", "CalendarDays": "日历", "Camera": "相机", "Captions": "字幕 CC", "Check": "勾选", "CheckCircle2": "成功", "ChevronDown": "向下", "ChevronLeft": "向左", "ChevronRight": "向右", "ChevronUp": "向上", "ChevronsLeft": "双左", "ChevronsRight": "双右", "CircleAlert": "提示", "CircleDashed": "虚线圆", "Clapperboard": "场记板", "Clock": "时钟", "Cloud": "云", "CloudDownload": "云下载", "CloudUpload": "云上传", "Code": "代码", "Coins": "积分", "Compass": "探索", "Contact": "联系人", "Copy": "复制", "CornerDownLeft": "回车", "Cpu": "算力芯片", "CreditCard": "银行卡", "Crop": "裁剪", "Crown": "会员", "Database": "数据库", "Download": "下载", "Eraser": "橡皮擦", "ExternalLink": "外部链接", "Eye": "显示", "EyeOff": "隐藏", "FastForward": "快进", "File": "文件", "FileAudio": "音频文件", "FileCode": "代码文件", "FileImage": "图片文件", "FileText": "文档", "FileVideo": "视频文件", "Files": "多文件", "Film": "胶片", "Fingerprint": "指纹", "Focus": "对焦", "Folder": "文件夹", "FolderOpen": "打开文件夹", "FolderPlus": "新建文件夹", "FolderTree": "目录树", "Frame": "画框", "Gauge": "仪表", "Gem": "钻石", "Gift": "礼物", "GitBranch": "分支", "GitMerge": "合并", "Globe": "全球", "Grid3x3": "网格", "Group": "编组", "Hand": "抓手", "HardDrive": "硬盘存储", "Headphones": "耳机", "Heart": "喜欢", "HelpCircle": "帮助", "History": "历史记录", "Home": "首页", "Hourglass": "沙漏", "Image": "图片", "Images": "图集", "Inbox": "收件箱", "Info": "信息", "Italic": "斜体", "Key": "密钥", "Languages": "多语言", "Laptop": "笔记本", "Layers": "图层", "LayoutDashboard": "仪表盘", "LayoutGrid": "宫格布局", "LayoutList": "列表布局", "Lightbulb": "灵感", "LineChart": "折线图", "Link": "链接", "ListFilter": "筛选", "ListVideo": "视频列表", "Loader2": "加载中", "Lock": "锁定", "LogIn": "登录", "LogOut": "退出", "Mail": "邮件", "Maximize": "全屏", "Maximize2": "放大窗口", "Megaphone": "公告", "Menu": "菜单", "MessageCircle": "聊天", "MessageSquare": "消息", "MessagesSquare": "会话", "Mic": "麦克风", "MicOff": "静音麦克风", "Minimize2": "缩小窗口", "Minus": "减", "Monitor": "显示器", "MonitorPlay": "屏幕播放", "Moon": "深色", "MoreHorizontal": "更多", "MoreVertical": "更多竖向", "MousePointer2": "指针", "MousePointerClick": "点击", "Move": "移动", "Music": "音乐", "Music2": "音符", "Network": "网络", "Orbit": "轨道", "Package": "包裹", "Palette": "调色板", "PanelLeft": "侧边栏", "Paperclip": "附件", "Pause": "暂停", "PenTool": "钢笔", "Pencil": "编辑", "PencilLine": "书写", "Phone": "电话", "PieChart": "饼图", "Pin": "置顶", "Pipette": "取色器", "Play": "播放", "Plug": "插件", "Plus": "添加", "Power": "电源", "Projector": "投影", "Radio": "广播", "Receipt": "账单", "RectangleHorizontal": "横屏", "RectangleVertical": "竖屏", "Redo2": "重做", "RefreshCw": "刷新", "Repeat": "循环", "Rewind": "快退", "RotateCcw": "重置", "Ruler": "标尺", "Save": "保存", "ScanFace": "人脸识别", "Scissors": "剪辑", "Search": "搜索", "Send": "发送", "Server": "服务器", "Settings": "设置", "Shapes": "形状", "Share2": "分享", "Shield": "安全", "ShieldCheck": "安全认证", "ShoppingCart": "购物车", "Shuffle": "随机", "SkipBack": "上一个", "SkipForward": "下一个", "SlidersHorizontal": "调节", "Smartphone": "手机", "Sparkle": "闪光", "Sparkles": "AI 生成", "Spline": "曲线", "Square": "方形", "SquarePlay": "播放框", "Star": "收藏", "Subtitles": "字幕", "Sun": "浅色", "Table2": "表格", "Tablet": "平板", "Tag": "标签", "TextCursorInput": "输入框", "Timer": "计时器", "Trash2": "删除", "TrendingDown": "下降趋势", "TrendingUp": "上升趋势", "TriangleAlert": "三角警告", "Tv": "电视", "Type": "文字", "Underline": "下划线", "Undo2": "撤销", "Ungroup": "取消编组", "Unlock": "解锁", "Upload": "上传", "User": "用户", "UserCheck": "已认证用户", "UserCog": "用户管理", "UserPlus": "添加用户", "Users": "团队", "Video": "视频", "VideoOff": "关闭视频", "Volume2": "音量", "VolumeX": "静音", "Wallet": "钱包", "Wand2": "魔法棒", "WandSparkles": "智能魔法", "Workflow": "工作流", "X": "关闭", "XCircle": "错误", "Zap": "闪电", "ZoomIn": "放大", "ZoomOut": "缩小"}
// 保留现有图标库中的全部图标（未在分类清单中的归入“其他”）
const OUT = '/workspaces/default/code/src/aurora-kit/ds/icons.tsx'
const exist = [...readFileSync(OUT, 'utf8').matchAll(/^export const ([A-Za-z0-9]+) = make\(/gm)].map((m) => m[1])
const cat = {}
for (const [c, list] of Object.entries(CATS)) for (const n of list.split(' ').filter(Boolean)) cat[n] ??= c
for (const n of Object.keys(cat)) cat[n] = '通用'
for (const n of exist) if (!n.startsWith('Wx')) cat[n] ??= '通用'

/** 与 kit 组件重名的图标，额外导出 XxxIcon 别名 */
const CLASH = ['Check', 'Upload', 'Tag', 'Menu', 'LineChart', 'PieChart', 'Square', 'Frame', 'Image', 'Type']

/** 面积估算：选出最大的封闭轮廓作为面性主体；过小（如圆点）则视为纯线性图标 */
function area([t, a]) {
  const num = (k) => parseFloat(a[k] ?? '0')
  if (t === 'circle') return Math.PI * num('r') ** 2
  if (t === 'ellipse') return Math.PI * num('rx') * num('ry')
  if (t === 'rect') return num('width') * num('height')
  if (t === 'polygon' || (t === 'path' && /z\s*$/i.test(a.d ?? ''))) {
    const ns = ((a.d ?? a.points ?? '').match(/-?\d*\.?\d+/g) ?? []).map(Number).filter((v) => v >= 0 && v <= 24)
    const xs = ns.filter((_, i) => i % 2 === 0), ys = ns.filter((_, i) => i % 2 === 1)
    if (!xs.length || !ys.length) return 0
    return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) * 0.6
  }
  return 0
}
/** 轮廓路径未显式闭合、但视觉上是完整形状的图标：取最长路径作为主体 */
const FORCE_SOLID = 'Heart Bell BellRing Moon Sparkle Sparkles WandSparkles Settings AlertTriangle TriangleAlert MessageCircle Phone Eye Lightbulb Gauge ShoppingCart Wallet Building2 Brain'.split(' ')
function bodyOf(node, name) {
  if (FORCE_SOLID.includes(name)) {
    let best = -1, len = 0
    node.forEach(([t, a], i) => { if (t === 'path' && (a.d ?? '').length > len) { len = a.d.length; best = i } })
    return best
  }
  let best = -1, max = 0
  node.forEach((el, i) => { const v = area(el); if (v > max) { max = v; best = i } })
  return max >= 40 ? best : -1
}

/* ---------------- 万象拓影：产品专属图标 [导出名, 中文名, 源图标 | 自绘] ---------------- */
const WX = [
  ['WxInspirationHub', '灵感库', 'Lightbulb'], ['WxAssetLibrary', '资产库', ['asset-folder']], ['WxSmartCreate', '万象智作', 'WandSparkles'],
  ['WxDreamFactory', '一键梦工厂', ['dream-factory']], ['WxCanvasStudio', '万象画布', ['node-canvas']], ['WxToolbox', '百宝箱', ['treasure-chest']],
  ['WxMyWorks', '我的作品', ['clapperboard']], ['WxAdCompass', '投放罗盘', ['ad-compass']], ['WxSystemAdmin', '系统管理', 'Settings'],
  ['WxBeanAdmin', '影豆管理', 'Coins'], ['WxEnterpriseAdmin', '企业管理', 'Building2'], ['WxFinanceStats', '财务统计', 'CircleDollarSign'],
  ['WxQueue', '队列管理', 'ListOrdered'], ['WxTip', '提示', 'CircleAlert'], ['WxAiImage', 'AI生图', 'ImagePlus'],
  ['WxRecord', '在线录音', 'Mic'], ['WxNewFolder', '新建文件夹', 'FolderPlus'], ['WxUploadAsset', '上传素材', 'CloudUpload'],
  ['WxSearch', '搜索', 'Search'], ['WxSort', '排序', 'ArrowUpDown'], ['WxDelete', '删除', 'Trash2'],
  ['WxEdit', '编辑', 'Pencil'], ['WxImport', '导入', 'Import'], ['WxExport', '导出', 'FileOutput'],
  ['WxShare', '分享', 'Share2'], ['WxProductLibrary', '商品库', 'Store'], ['WxDigitalHuman', '数字人', 'PersonStanding'],
  ['WxMaterialLibrary', '素材库', 'LibraryBig'], ['WxOpen', '打开', 'FolderOpen'], ['WxCopy', '复制', 'Copy'],
  ['WxPaste', '粘贴', 'ClipboardPaste'], ['WxCut', '剪切', 'Scissors'], ['WxMove', '移动', 'Move'],
  ['WxRename', '重命名', 'TextCursorInput'], ['WxPlay', '播放', 'Play'], ['WxDetail', '详情', 'ScrollText'],
  ['WxImage', '图片', 'Image'], ['WxAudio', '音频', 'AudioLines'], ['WxVideo', '视频', 'Video'],
  ['WxReport', '报告', 'FileBarChart'], ['WxProfile', '个人信息', 'CircleUser'], ['WxMessageCenter', '消息中心', 'MessageSquareMore'],
  ['WxOrder', '订单', 'Receipt'], ['WxTeamAdmin', '团队管理', 'Users'], ['WxFeedback', '用户反馈', 'MessageSquareText'],
  ['WxHitBreakdown', '爆款拆解', 'Puzzle'], ['WxHitReplicate', '爆款复刻', 'CopyPlus'], ['WxFreeCreate', '自主创作', 'PenTool'],
  ['WxElementLab', '元素工坊', 'Shapes'], ['WxReverseLab', '逆向工坊', 'ArrowLeftRight'], ['WxBatchReplicate', '批量复刻', 'Layers'],
  ['WxSliceFission', '切片裂变', 'Split'], ['WxVideoGen', '视频生成', 'Clapperboard'], ['WxVideoEdit', '视频剪辑', 'Film'],
  ['WxSubtitle', '字幕', 'Captions'], ['WxTransition', '转场', 'Blend'], ['WxSoundFx', '音效', 'AudioWaveform'],
  ['WxFrame', '画面', 'MonitorPlay'], ['WxBeauty', '美颜', 'Smile'], ['WxPause', '暂停', 'Pause'],
  ['WxForward', '前进', 'FastForward'], ['WxBackward', '后退', 'Rewind'], ['WxSound', '声音', 'Volume2'],
  ['WxMute', '静音', 'VolumeX'], ['WxSplit', '分割', ['clip-split']], ['WxTrimLeft', '向左裁剪', ['clip-trim-left']],
  ['WxTrimRight', '向右裁剪', ['clip-trim-right']], ['WxClipDelete', '删除片段', ['clip-delete']], ['WxAlignLeft', '左对齐', 'AlignLeft'], ['WxAlignRight', '右对齐', 'AlignRight'],
  ['WxAlignCenter', '居中对齐', 'AlignCenter'], ['WxBold', '加粗', 'Bold'], ['WxUnderline', '下划线', 'Underline'],
  ['WxStrikethrough', '删除线', 'Strikethrough'], ['WxItalic', '斜体', 'Italic'], ['WxAnalyze', '解析', 'ScanSearch'],
  ['WxFission', '裂变', 'GitFork'], ['WxInfo', '信息', 'Info'], ['WxRefresh', '刷新', 'RefreshCw'],
  ['WxRestart', '重新开始', 'RotateCcw'], ['WxCancel', '取消', 'X'],
  ['WxRatio9x16', '9:16', ['ratio', 9, 16]], ['WxRatio16x9', '16:9', ['ratio', 16, 9]], ['WxRatio4x3', '4:3', ['ratio', 4, 3]],
  ['WxRatio3x4', '3:4', ['ratio', 3, 4]], ['WxRatio1x1', '1:1', ['ratio', 1, 1]],
  ['WxRes480', '480P', ['res', '480P']], ['WxRes720', '720P', ['res', '720P']], ['WxRes1080', '1080P', ['res', '1080P']],
  ['WxRes2K', '2K', ['res', '2K']], ['WxRes4K', '4K', ['res', '4K']],
  ['WxScript', '脚本', 'FileText'], ['WxAiAssistant', 'AI助手', 'Bot'], ['WxStoryboard', '分镜', 'GalleryHorizontal'],
  ['WxClip', '片段', 'SquarePlay'], ['WxArtboard', '画板', 'PanelsTopLeft'], ['WxCanvas', '画布', 'Frame'],
  ['WxHistory', '历史', 'History'], ['WxAiModel', 'AI模型', 'BrainCircuit'], ['WxParams', '参数', 'SlidersHorizontal'],
  ['WxStyle', '风格', 'Palette'], ['WxTarget', '目标', 'Target'], ['WxType', '类型', 'Tags'],
  ['WxSend', '发送', 'Send'], ['WxBind', '绑定', 'Link'], ['WxSave', '保存', 'Save'],
  ['WxPhone', '手机', 'Smartphone'], ['WxEmail', '邮箱', 'Mail'], ['WxPassword', '密码', 'KeyRound'], ['WxEnterprise', '企业', 'Building2'],
]
/** 万象拓影小分类：未列出的归入“其他” */
const WX_SUB = { 导航: '灵感库 资产库 万象智作 一键梦工厂 万象画布 百宝箱 我的作品 投放罗盘 系统管理 影豆管理 企业管理 财务统计'.split(' ') }
const subOf = (zh) => Object.entries(WX_SUB).find(([, l]) => l.includes(zh))?.[0] ?? '其他'
/** 自绘：画幅比例（按比例的圆角框）与分辨率（带文字的徽标） */
/** 单独绘制的万象拓影图标（首个元素为面性主体） */
const DRAWN = {"clip-split": [["path", {"d": "M6 4h4v16H6"}], ["path", {"d": "M18 4h-4v16h4"}]], "clip-trim-left": [["path", {"d": "M18 4h-4v16h4"}], ["circle", {"cx": "6.5", "cy": "4", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "10", "cy": "4", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "10", "cy": "7.2", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "10", "cy": "10.4", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "10", "cy": "13.6", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "10", "cy": "16.8", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "10", "cy": "20", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "6.5", "cy": "20", "r": "0.8", "fill": "currentColor", "stroke": "none"}]], "clip-trim-right": [["path", {"d": "M6 4h4v16H6"}], ["circle", {"cx": "17.5", "cy": "4", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "14", "cy": "4", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "14", "cy": "7.2", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "14", "cy": "10.4", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "14", "cy": "13.6", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "14", "cy": "16.8", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "14", "cy": "20", "r": "0.8", "fill": "currentColor", "stroke": "none"}], ["circle", {"cx": "17.5", "cy": "20", "r": "0.8", "fill": "currentColor", "stroke": "none"}]], "clip-delete": [["path", {"d": "M4 6h16"}], ["path", {"d": "M12 3v3"}], ["path", {"d": "M6.5 6v14h11V6"}]], "dream-factory": [["path", {"d": "M3 20v-8.5l4.5 2.6v-2.6l4.5 2.6V9.5A1.5 1.5 0 0 1 13.5 8h4A1.5 1.5 0 0 1 19 9.5V20Z"}], ["path", {"d": "M14.2 20v-3.2h2.6V20"}], ["path", {"d": "M6.5 3.2l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8Z"}]], "node-canvas": [["rect", {"x": "2.5", "y": "3.5", "width": "19", "height": "17", "rx": "3"}], ["rect", {"x": "5.5", "y": "10", "width": "4", "height": "4", "rx": "1"}], ["rect", {"x": "14.5", "y": "6.5", "width": "4", "height": "4", "rx": "1"}], ["rect", {"x": "14.5", "y": "13.5", "width": "4", "height": "4", "rx": "1"}], ["path", {"d": "M9.5 12h2v-3.5h3M11.5 12v3.5h3"}]], "treasure-chest": [["path", {"d": "M3 9.5A4.5 4.5 0 0 1 7.5 5h9A4.5 4.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z"}], ["path", {"d": "M3 11.5h6.5M14.5 11.5H21"}], ["path", {"d": "M7.5 5.3v6.2M16.5 5.3v6.2"}], ["rect", {"x": "9.5", "y": "9.5", "width": "5", "height": "5", "rx": "1.2"}], ["path", {"d": "M12 11.6v1"}]], "clapperboard": [["rect", {"x": "3", "y": "9", "width": "18", "height": "11.5", "rx": "2"}], ["path", {"d": "M3.4 7.6 3 5.9a1.2 1.2 0 0 1 .9-1.45L17.7 1.3a1.2 1.2 0 0 1 1.45.9l.4 1.75Z"}], ["path", {"d": "m7.6 3.7 2.3 2.6M12.3 2.6l2.3 2.6"}], ["path", {"d": "M3 12.5h18M8 9l-2 3.5M13 9l-2 3.5M18 9l-2 3.5"}], ["path", {"d": "M10.6 14.6v3.8l3.1-1.9Z"}]], "ad-compass": [["circle", {"cx": "12", "cy": "12", "r": "9.5"}], ["path", {"d": "M12 4.2v1.6M12 18.2v1.6M4.2 12h1.6M18.2 12h1.6"}], ["path", {"d": "m7.5 15.2 3-3 2.3 2 3.7-4.2"}], ["path", {"d": "M13.8 10h2.7v2.7"}]]}
function custom([kind, a, b]) {
  if (DRAWN[kind]) return DRAWN[kind]
  // 资产库：文件夹 + AI 星星（大小两颗四角星），文件夹为面性主体，星星在面性中镂空
  if (kind === 'asset-folder')
    return [
      ['path', { d: 'M3 7.5A2.5 2.5 0 0 1 5.5 5H9.2l2 2h7.3A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z' }],
      ['path', { d: 'M11.5 10.2l.95 2.35 2.35.95-2.35.95-.95 2.35-.95-2.35-2.35-.95 2.35-.95Z' }],
      ['path', { d: 'M16.4 9.4l.4.75.75.4-.75.4-.4.75-.4-.75-.75-.4.75-.4Z' }],
    ]
  if (kind === 'ratio') {
    const k = 18 / Math.max(a, b), w = +(a * k).toFixed(2), h = +(b * k).toFixed(2)
    return [['rect', { x: String(+(12 - w / 2).toFixed(2)), y: String(+(12 - h / 2).toFixed(2)), width: String(w), height: String(h), rx: '2' }]]
  }
  const fs = a.length >= 5 ? '6' : a.length === 4 ? '6.8' : '8.5'
  return [
    ['rect', { x: '2', y: '5', width: '20', height: '14', rx: '3' }],
    ['text', { x: '12', y: '12.4', textAnchor: 'middle', dominantBaseline: 'middle', fontSize: fs, fontWeight: '700', fontFamily: 'Barlow, D-DIN PRO, sans-serif', fill: 'currentColor', stroke: 'none', $t: a }],
  ]
}

const rows = []
const miss = []
for (const n of Object.keys(cat).sort()) {
  const m = idx.match(new RegExp(`default as ${n}[,\\s}][^;]*from '(\\./icons/[^']+)'`))
  if (!m) { miss.push(n); continue }
  const mod = await import(pathToFileURL(L + m[1].slice(2)).href)
  const node = mod.__iconData.node.map(([t, a]) => [t, Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'key'))])
  rows.push({ n, k: mod.__iconData.name, c: cat[n], node, b: bodyOf(node, n), zh: ZH[n] ?? n })
}
for (const [n, zh, src] of WX) {
  let node, k
  if (Array.isArray(src)) {
    node = custom(src); k = src[0] === 'asset-folder' || DRAWN[src[0]] ? 'wx-' + src[0] : 'wx-' + zh.toLowerCase().replace(/[:]/g, 'x')
  } else {
    const m = idx.match(new RegExp(`default as ${src}[,\\s}][^;]*from '(\\./icons/[^']+)'`))
    if (!m) { miss.push(src); continue }
    const mod = await import(pathToFileURL(L + m[1].slice(2)).href)
    node = mod.__iconData.node.map(([t, a]) => [t, Object.fromEntries(Object.entries(a).filter(([kk]) => kk !== 'key'))])
    k = 'wx-' + mod.__iconData.name
  }
  rows.push({ n, k, c: '万象拓影', s: subOf(zh), node, b: bodyOf(node, src), zh })
}
const SUB_ORDER = [...Object.keys(WX_SUB), '其他']
rows.sort((a, b) => (a.c !== b.c ? (a.c === '万象拓影' ? -1 : 1) : a.s && b.s ? SUB_ORDER.indexOf(a.s) - SUB_ORDER.indexOf(b.s) : 0))

let out = `/**
 * Aurora Kit 内置图标库（纯本地，无任何外链 / npm 依赖）
 * 路径数据来自 Lucide（ISC License · https://lucide.dev），由 guidelines/scripts 生成；API 与 lucide-react 一致。
 *
 * 线宽规范（未显式传 strokeWidth 时自动套用，单位为实际像素）：
 *   尺寸 < 24 → 0.75px · 24 ≤ 尺寸 < 32 → 1px · 32 ≤ 尺寸 < 40 → 1.75px · 40 ≤ 尺寸 ≤ 60 → 2px · 尺寸 > 60 → 2px × 尺寸 / 60
 * 风格：variant="line"（线性，默认）· variant="solid"（面性：最大的封闭轮廓填实，内部细节镂空）。
 *   只有存在足够大封闭轮廓的图标才提供面性（ICONS[].solid / Icon.solid），其余图标传 solid 时仍按线性绘制。
 *
 * 分类：万象拓影（产品专属，导出名以 Wx 开头）· 通用。
 * 新增图标：从 lucide.dev 复制 SVG 子元素，按下方 ICON_DATA 格式追加一行 [导出名, kebab 名, 分类, 节点]，并在文件底部导出。
 */
import type { ReactElement, SVGProps } from 'react'
import { useId } from 'react'

type El = [string, Record<string, string>]
export type IconVariant = 'line' | 'solid'
export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number; strokeWidth?: number | string; absoluteStrokeWidth?: boolean; variant?: IconVariant }
export type LucideIcon = ((p: IconProps) => ReactElement) & { iconName: string; category: string; solid: boolean }

/** 线宽规范：返回实际像素线宽 */
export function strokeFor(size: number) {
  if (size < 24) return 0.75
  if (size < 32) return 1
  if (size < 40) return 1.75
  if (size <= 60) return 2
  return (2 * size) / 60
}

/** 绘制节点；文字节点（$t）用填充而非描边，extra / textExtra 分别覆盖图形与文字属性 */
const draw = (node: El[], extra?: Record<string, string | number>, textExtra?: Record<string, string | number>) =>
  node.map(([tag, { $t, ...a }], i) => {
    if (tag === 'text') return <text key={i} {...a} {...textExtra}>{$t}</text>
    const T = tag as 'path'
    return <T key={i} {...a} {...extra} />
  })

function make(name: string, category: string, node: El[], body = -1): LucideIcon {
  const C = ({ size = 24, strokeWidth, absoluteStrokeWidth, variant = 'line', className = '', ...rest }: IconProps) => {
    const id = useId()
    // 未指定时按线宽规范；指定 strokeWidth 时保持 lucide 语义（viewBox 单位，或 absoluteStrokeWidth 时为像素）
    const sw = strokeWidth === undefined ? (strokeFor(size) * 24) / size : absoluteStrokeWidth ? (Number(strokeWidth) * 24) / size : Number(strokeWidth)
    const b = variant === 'solid' ? body : -1
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={rest['aria-label'] ? undefined : true}
        className={\`ak-icon ak-icon-\${name} \${className}\`}
        {...rest}
      >
        {b < 0 ? (
          draw(node)
        ) : (
          <>
            <defs>
              {/* 主体减去细节 / 细节减去主体：主体实心，内部线条镂空，外部线条照常显示 */}
              <mask id={\`\${id}a\`} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
                <rect x="-2" y="-2" width="28" height="28" fill="black" />
                {draw([node[b]], { fill: 'white', stroke: 'white' })}
                {draw(node.filter((_, i) => i !== b), { fill: 'none', stroke: 'black', strokeWidth: Math.max(sw, 1.6) }, { fill: 'black' })}
              </mask>
              <mask id={\`\${id}b\`} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
                <rect x="-2" y="-2" width="28" height="28" fill="white" />
                {draw([node[b]], { fill: 'black', stroke: 'black' })}
              </mask>
            </defs>
            <g mask={\`url(#\${id}a)\`}>{draw([node[b]], { fill: 'currentColor' })}</g>
            <g mask={\`url(#\${id}b)\`}>{draw(node.filter((_, i) => i !== b), undefined, { fill: 'none' })}</g>
          </>
        )}
      </svg>
    )
  }
  return Object.assign(C, { iconName: name, category, solid: body >= 0 })
}

`
out += `export const ICON_CATEGORIES = ['万象拓影', '通用'] as const\n/** 分类下的小分类 */\nexport const ICON_SUBCATEGORIES: Record<string, readonly string[]> = { 万象拓影: ${JSON.stringify(SUB_ORDER)} }\n\n`
for (const r of rows) out += `export const ${r.n} = make('${r.k}', '${r.c}', ${JSON.stringify(r.node)}${r.b >= 0 ? `, ${r.b}` : ''})\n`
out += `\n/* 与 kit 组件重名的图标别名 */\n`
for (const n of CLASH) if (rows.find((r) => r.n === n)) out += `export const ${n}Icon = ${n}\n`
out += `\n/** 图标注册表：图标页与检索使用 */\nexport const ICONS: { name: string; zh: string; id: string; category: string; sub?: string; solid: boolean; C: LucideIcon }[] = [\n${rows.map((r) => `  { name: '${r.n}', zh: '${r.zh}', id: '${r.k}', category: '${r.c}',${r.s ? ` sub: '${r.s}',` : ''} solid: ${r.b >= 0}, C: ${r.n} },`).join('\n')}\n]\n`
writeFileSync('/workspaces/default/code/src/aurora-kit/ds/icons.tsx', out)
console.log('icons', rows.length, 'solid', rows.filter((r) => r.b >= 0).length, 'missing', miss.join(' '), 'noZh', rows.filter((r) => !ZH[r.n]).map((r) => r.n).join(' '))
