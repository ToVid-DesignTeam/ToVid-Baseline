/**
 * Aurora Kit — 公共 API（纯本地文件，无 npm 依赖）
 * 业务代码只从 '@/aurora-kit'（或相对路径 './aurora-kit'）导入；不要深层引用 ds/* 内部文件。
 */
import './ds/fonts'

/* ---------- 令牌（JS 侧，供图表 / 文档读取；样式请使用 Tailwind 令牌类） ---------- */
export { colorGroups, typeScale, spacing, radii, shadows, gradients, motion } from './ds/tokens'
export { CHART_COLORS } from './ds/charts'

/* ---------- 栅格与布局 ---------- */
export * from './grid-kit'
export { nn, cols, spanPx, useCompact, ShellCtx, useShell, AutoGrid, MasonryGrid } from './ds/layout'

/* ---------- 基础 ---------- */
export { Icon, Panel, Tag, Mono, copyText } from './ds/ui'
export { G, IconBtn } from './ds/glyphs'
export { AnimIcon, animCss } from './ds/animIcons'
export { AuroraLogo } from './ds/logo'
export { GlowMatrix, GlowGrid, GlowLayers, AuroraBg } from './ds/glow'
export { ScrollArea } from './ds/scroll'

/* ---------- 按钮 / 卡片 / 导航 ---------- */
export { AppNav, ThemeSwitch, type NavItem, type NavGroup } from './ds/appNav'
export { Btn, CreditBtn, ExpandBtn, ResourceCard, TaskCard, StorageMini, StorageDetail, StorageRing, StorageAlert, SideNav } from './ds/components'
export { VideoCard, ImageCard, AudioCard, HumanCard, Masonry, MediaCard, MediaBlank, ThumbBadge, MoreMenu, ActionMenu, FeedVideoCard, FeedVideoSkeleton, FEED_CARD_EXTRA, RankTag, type FeedVideo, type CardAction, type MenuAnchor } from './ds/mediaCards'
export { AssetCard, DropZone, useAssetDrag, AssetFolder, AssetThumb, AssetGlyph, AssetWave, BatchBar, ASSET_TONE, type AssetRoot, type BatchAction } from './ds/assetCards'
export { ELEMENT_TONE, type ElementCat } from './ds/elementTone'
export { TopBar, PageTitle, Breadcrumb, BackSteps, StepActions, StepFab, StepCollapse, useStepDock, SearchAction, Dropdown, FilterAction, SpaceAction, SortAction, SORT_KEYS, SORT_DIRS, UnderlineTabs, ActionBtn, Menu, MenuItem } from './ds/topbar'
export { DateRangePicker, dayNo, fromDayNo, todayNo, lastDays, fmtDay, fmtRange, type DateRange } from './ds/dateRange'

/* ---------- 表单 ---------- */
export { FIELD_GAP, Field, FieldLayout, Check, Switch, Slider, Upload, Transfer } from './ds/forms'
export type { FieldLayoutKind } from './ds/forms'

/* ---------- 数据展示 ---------- */
export { Box } from './ds/table'
export { Pager } from './ds/pager'
export { TreeRow, TreeGroup, TREE_INDENT } from './ds/tree'
export { Node as StepNode } from './ds/steps'
export {
  LineChart, AreaChart, BarChart, PieChart, RoseChart, RadarChart, ScatterChart,
  CandleChart, BoxChart, HeatChart, GaugeChart, GraphChart, GeoChart,
  Tooltip as ChartTooltip, Legend as ChartLegend,
} from './ds/charts'

/* ---------- 加载 ---------- */
export { Ring, ProgressRing, Skeletons } from './ds/loading'

/* ---------- 弹窗 ---------- */
export { Modal, MediaDetail, type MediaSource, type MediaStat, type MediaAction, type MediaGallery, type MediaTag, type MediaMeta, ShotDetail, SHOT_SIDE, type ShotSection, Drawer, ConfirmModal, TipHead, TitleHead, TabHead, Body as ModalBody, Foot as ModalFoot, sizeSpec, modalWidth, MEDIA } from './ds/modal'

/* ---------- 信息反馈（全局唯一实现） ---------- */
export { FeedbackHost, toast, notify, remind, dismiss, ToastView, NotifyView, RemindView, ActivityCard, ToneIcon, toneStyle, FEEDBACK, type Tone } from './ds/feedback'

/* ---------- 图标（本地 Lucide 子集；与组件同名的 Check / Upload 请用 Icons.Check / Icons.Upload） ---------- */
export * from './ds/icons'
export * as Icons from './ds/icons'
export { WxBean, WxLogoMarkLight, WxLogoMarkDark, WxLogoFullLight, WxLogoFullDark } from './ds/iconsCustom'
