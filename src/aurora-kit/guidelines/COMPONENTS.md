# Aurora UI · 组件目录

导入（纯本地文件）：`import { Btn, Panel, toast, Search } from '@/aurora-kit'`，栅格：`import { GridLayout, Span, useGrid } from '@/aurora-kit/grid-kit'`，规范页：`import { Buttons } from '@/aurora-kit/showcase'`。也可以按文件位置写相对路径，比如在 `src/App.tsx` 里写 `./aurora-kit`。
“参考”一列是相对 `src/aurora-kit/` 的源码路径，里面有完整用法示例（只读）。

## 布局 / 栅格
| 组件 / API | 用途 | 主要参数 | 参考 |
|---|---|---|---|
| `GridLayout` | 应用外框：导航 + 24 列内容区 | `container: 'fluid' \| 'constrained'`，`nav: (g) => ReactNode`，`showGrid?`，`hideNav?`（完全隐藏导航，如全屏编辑器） | `grid-kit/README.md` |
| `Span` | 栅格子项 | `n` 列数，`rows?` | grid-kit |
| `useGrid()` | 读取当前栅格：`C` 列宽、`PAD`、`navOpen`、`overlay`、`toggleNav()` | — | grid-kit |
| `nn(regular, compact, isCompact)` | 给 `.g-row` 或其子项设置每项列数 | — | `ds/layout.tsx` |
| `cols(regular, compact, isCompact)` | 面板内等宽网格 | — | `ds/layout.tsx` |
| `useCompact()` | 是否紧凑密度（窄视口自动降列） | — | `ds/layout.tsx` |
| CSS `.g-sec` / `.g-row` | 继承页面 24 列的子网格，行间距 16 | — | `styles.css` |
| `GlowGrid` / `GlowLayers` | 流光按钮矩阵：容器写入指针坐标，子项（`data-glow` + `group/t` + `relative overflow-hidden`）内放 `GlowLayers` | `radius`，`className`，`style` | `ds/glow.tsx` |
| `AuroraBg` | 背景渐变漂移（紫 / 蓝 / 粉色团），放在 relative + overflow-hidden 容器内；自带圆角裁切（继承父级圆角 + 遮罩），任意圆角容器不漏角 | `speed?` 倍速（默认 1），`shared?`（GlowGrid 内多个按钮共用同一片连续渐变），`veil?` 上层遮罩 | `ds/glow.tsx` |
| CSS `.hero-glow` `.dot-grid` `.t-hero` `.text-brand` | 顶部中心光晕 / 网格点（`--canvas-grid`，20px）/ 特殊大标题（思源黑体 800 48，SIL OFL 可商用）/ 品牌渐变文字 | — | `styles.css` |
| `AutoGrid` | 自适应卡片网格：不受 24 列约束，仅保留页面外边距；按宽度自动定列数（每列 ≥ `min`，最多 `max` 列）。默认 232 / 5 列 / 间距 16：1440 宽导航展开 4 列、收起 5 列 | `min`，`max`，`gap`，`rows?`（只显示前 N 行），`fill?`（按剩余高度自动行数，超出时底部 `mask-image` 渐隐，不滚动；容器需确定高度），`fade?`（渐隐高度，默认 96），`onClip?`（是否有卡片被隐藏） | `ds/layout.tsx` |
| `MasonryGrid` | 瀑布流卡片列表（灵感视频）：列数规则同 `AutoGrid`（默认 232 / 5 列 / 间距 16：1440 宽导航展开 4 列、收起 5 列），按 `ratio` 估算高度放入最矮列，各列独立堆叠；追加条目时已有位置不变，适合分批懒加载 | `items`，`ratio(it)`（宽 / 高），`render(it)`，`keyOf(it)`，`min`，`max`，`gap`，`extra`（卡片非图片部分高度估算，灵感视频卡片用 `FEED_CARD_EXTRA`） | `ds/layout.tsx` |
| `ScrollArea` | 隐藏滚动条的滚动容器，支持拖拽和按钮滚动；横向区域滚轮映射为横向滚动，带 `data-wheel-skip` 的子区域（如表格冻结列）不映射 | `axis 'x'\|'y'`，`showScrollbar`，`drag`，`buttons`，`step`，`onScrollInfo?`（滚动进度 0–1），`onEdge?`（`{ start, end }`，为 false 表示该侧仍有被隐藏内容） | `ds/scroll.tsx` |

## 导航
| 组件 | 用途 | 主要参数 | 参考 |
|---|---|---|---|
| `SideNav` | 左侧导航（展开 240 / 折叠 64、导航项行高 40、项间距 2、分组标题 12px、折叠时悬浮 LOGO 变为展开按钮、分组、选中指示、主题切换、折叠提示）演示实现；正式应用以它为结构模板 | — | `ds/components.tsx` |
| `TopBar` | 内容区吸顶顶栏：静止时透明、距顶 24，滚动后变毛玻璃；左右无内边距，直接对齐页面栅格 | `scroller` 滚动容器 ref，`left`，`right`，`className?`（仅在无栅格容器中补内边距） | `ds/topbar.tsx` |
| `PageTitle` | 一级页面标题 | `name` | 同上 |
| `Breadcrumb` | 面包屑：最多完整显示三级，超出折叠 | `path: string[]`，`onGo(depth)`，`last?`（自定义当前层级渲染，如行内改名） | 同上 |
| `BackSteps` / `StepActions` | 步骤流页面：TopBar 右侧步骤条 / 内容区底部悬浮条（页面提示 + ← + 下一步→ + 收起），放在滚动容器末尾，悬浮在内容上层、相对内容区居中；内容区需预留底部滚动留白，避免末尾内容被遮挡 | `step`，`onBack`，`onJump` / `step`，`setStep` | 同上 |
| `StepFab` / `StepCollapse` / `useStepDock` | 步骤操作栏收起：`StepCollapse` 为操作栏末尾的收起按钮；收起后显示 `StepFab` 圆形按钮（固定页面右下角，`N/M` 步骤进度 + 进度环），点击展开回底部中央；`useStepDock()` 返回全局共享的 `[collapsed, setCollapsed]`，同一流程各步骤同步。自定义步骤操作栏也须接入 | `StepFab: step,total,onClick`；`StepCollapse: onClick` | 同上 |
| `SearchAction` `Dropdown` `FilterAction` `SpaceAction` `ActionBtn` | 顶栏右侧操作：点击展开搜索 / 只显示值的下拉 / 筛选（显示已选数量）/ 空间（悬浮显示详情）/ 普通操作按钮（如新建文件夹） | `SearchAction: value?,onChange?,placeholder?`（传值即受控）；`Dropdown: icon,label,options,value,onChange,extra?`（`extra: {options,value,onChange}` 为分割线下方第二组选项，如排序方向「正序 / 倒序」，按钮显示「字段 · 方向」）；`FilterAction: groups?,value?,onChange?`（自定义筛选分组，传值即受控）；`ActionBtn: icon,children,onClick,active?,primary?`（`primary: accent \| pink \| blue` 为主按钮样式，与顶栏控件同高 36，用于页面主操作，如资产库「新建商品」pink /「新建数字人」blue /「上传素材」accent） | 同上 |
| `SortAction` / `SORT_KEYS` / `SORT_DIRS` | 顶栏排序（全站列表统一）：按钮只显示「排序」，不显示当前规则和方向；菜单为排序规则 名称 / 创建时间 / 更新时间 / 类型，分割线下方 正序 / 倒序。「类型」的顺序由各列表定义 | `value`，`dir`，`onChange`，`onDir`，`options?`，`dirs?` | `ds/topbar.tsx` |
| `UnderlineTabs` | 下划线选项卡（顶栏同高 36，14px Semibold，选中 fg + 2px accent 下划线）；一级页面以选项卡代替标题时放在 TopBar 左侧（如灵感中心） | `tabs`，`value`，`onChange(i)` | `ds/topbar.tsx` |
| `DateRangePicker` | 顶栏日期范围筛选：按钮始终显示范围 `MM.DD – MM.DD`；浮层左侧快捷范围（今天 / 近 7 / 30 / 90 天，点选即生效），右侧月历依次点选起止日期（悬浮预览），「确定」生效；不可选 `max` 之后的日期。默认值用 `lastDays(7)`（今天向前 7 天）。辅助：`dayNo` `fromDayNo` `todayNo` `fmtDay` `fmtRange` | `value: {from,to}`（日序号），`onChange`，`presets?: [名称, 天数][]`，`max?`，`label?` | `ds/dateRange.tsx` |
| `Menu` / `MenuItem` | 下拉菜单容器 / 菜单项 | `on?`，`onClick` | 同上 |

## 按钮 / 标签
| 组件 | 用途 | 主要参数 | 参考 |
|---|---|---|---|
| `Btn` | 按钮 | `v: primary \| secondary \| outline \| ghost \| danger`，`s: sm 32 \| md 40 \| lg 48`，以及原生 button 属性 | `ds/components.tsx` |
| `CreditBtn` | 扣积分（影豆）按钮：名称 + 右侧消耗标签（影豆图标 `WxBean` + D-DIN 数字）。所有扣影豆的操作统一用它，不要手拼 | `label: ReactNode`（可含加载图标），`cost`，`v`，`s`，`pill`，`disabled`，以及原生 button 属性（`onClick` 等） | 同上 |
| `ExpandBtn` | 悬浮时展开说明的图标按钮 | `icon`，`label`，`desc`，`tone` | 同上 |
| `IconBtn` | 行内图标操作按钮 | `n` 图标名，`label`，`tone: default \| danger \| accent` | `ds/glyphs.tsx` |
| `Tag` | 状态标签 | `tone: neutral \| accent \| success \| warning \| danger \| pink \| blue \| violet`（视频「已拆解」用 accent，数字人「N衍生」用 blue；作品来源：自主创作 accent · 元素工坊 pink · 逆向工坊 warning · 批量复刻 violet · 切片裂变 blue） | `ds/ui.tsx` |
| `Icon` / `G` / `AnimIcon` | 规范内置图标 / 字形 / 动效图标 | `name`，`size` | `ds/ui.tsx`，`ds/glyphs.tsx`，`ds/animIcons.tsx` |
| 内置图标库（341 个：万象拓影 112 个产品专属图标，导出名以 `Wx` 开头，如 `WxInspirationHub`、`WxRatio9x16`、`WxRes4K`；通用 229 个。分类见 `ICON_CATEGORIES`，清单见 `ICONS`；规范页“图标”可搜索预览） | 线性 / 面性图标，与 lucide-react 同名同 API；`variant: 'line' \| 'solid'`（只有 `ICONS[].solid` 为真的图标提供面性，其余图标只用线性）；`ICONS[].zh` 为中文名；不传 `strokeWidth` 时按线宽规范自动取值（`strokeFor(size)`）；与组件重名的用 `CheckIcon` / `UploadIcon` / `TagIcon` / `MenuIcon` / `LineChartIcon` / `PieChartIcon` 等别名 | `size`，`variant`，`strokeWidth`，`className` | `ds/icons.tsx` |
| `AuroraLogo` | 品牌 Logo | `size` | `ds/logo.tsx` |

## 卡片 / 面板
| 组件 | 用途 | 主要参数 | 参考 |
|---|---|---|---|
| `Panel` | 标准面板：无描边，背景 `surface`，圆角 16 | `title`，`meta`，`pad`，`className` | `ds/ui.tsx` |
| `ResourceCard` | 资源卡（4:3 预览图） | `i,title,author,price,cat,tag` | `ds/components.tsx` |
| `TaskCard` | 任务卡 | `title,status,tone,progress,due,items` | 同上 |
| `StorageMini` / `StorageDetail` / `StorageRing` / `StorageAlert` | 空间使用：简洁 / 明细 / 环形 / 告警 | — | 同上 |
| `VideoCard` `ImageCard` `AudioCard` `HumanCard` | 媒体卡（16:9 预览，标题 14 / 副标题 12）；更多操作位于标题行右侧，悬浮显示 | `it: Item` | `ds/mediaCards.tsx` |
| `MediaCard` / `MoreMenu` | 通用媒体卡外壳（更多菜单以浮层渲染，不受列表裁切 / 遮罩影响，下方空间不足时向上展开；16:9 预览 + 标题行 14 / 副标题 12 + 标题行右侧更多操作）/ 更多操作菜单 | `title`（可传行内编辑节点），`sub`，`badge?`（缩略图左上角标签，如任务来源 `Tag`、文件夹「N 个项目」，自动加不透明底衬），`media`，`foot`，`actions: (string \| CardAction)[]`，`onOpen`，`bare?`（无卡片底色，任务 / 项目卡片使用：仅四圆角缩略图 + 标题行（标题行左右 8px 内边距）；悬浮时显示`surface` 整体背景（80% 不透明度），四周内边距统一 8px，外扩不影响布局）；更多按钮 28×28、圆角 4、底色 `surface-2`，在标题 + 副标题区域垂直居中，悬浮卡片时 300ms 线性自右向左滑入 12px；移出时不位移，300ms 随卡片背景一起淡出；`CardAction: label,icon?,danger?,group?,onSelect?`（`group` 分组：相邻两项不同组时以横向分割线分隔，资产卡片按 查看 / 操作 / 删除 分组）；`MoreMenu: title,actions,place?,width?`（菜单宽度，默认 144；资产卡片为 168）（`below` 默认：按钮下方右对齐；`left`：菜单右上角对齐按钮左上角的左侧 4px、覆盖在卡片上方，资产卡片使用）；`ActionMenu: anchor,title,actions,onClose,keep?` 操作菜单浮层（`MoreMenu` 与右键菜单共用）：实测尺寸后定位，空间不足时自动翻转，始终限制在视口内（四周 8px）；`anchor: {kind:'below'\|'left',rect} \| {kind:'point',x,y}`（右键菜单传光标位置，默认在光标右下） | 同上 |
| `MediaBlank` / `ThumbBadge` | 任务卡片缺省缩略图：万象拓影图形 LOGO 灰色烙印（三层剪影压印，`.blank-mark`，深浅主题自动切换），用于未生成内容的任务 / 项目 / 画布 / 媒体卡片 `MediaCard` 的 `badge` 底衬（不透明 surface + `--shadow-1`，标签在亮色缩略图上也清晰） | `MediaBlank: size?`（默认 56） | 同上 |
| `FeedVideoCard` / `FeedVideoSkeleton` / `RankTag` | 灵感视频卡片（配合 `MasonryGrid`）：原比例缩略图，左上角 `RankTag` 排名（TOP 1–5 暖色渐变 + 光泽 `.rank-hot`，其余深色毛玻璃），右上角「复刻」图标按钮（`WxHitReplicate` 面性 `variant="solid"`，悬浮出现，传入 `onReplicate` 时显示），右下角时长；标题最多两行；40px 头像右侧两行（间距 4）对齐：作者名称 / 播放数 · 点赞数。悬浮 120ms 后静音自动播放（隐藏时长），缩略图底部出现播放控制器（贴底进度条可点击跳转 + 右上方 `00:00 / 00:00`）。懒加载中在列表末尾追加 6–8 张 `FeedVideoSkeleton` | `FeedVideoCard: v: FeedVideo（title,img,video?,ratio,duration,author,avatar,plays,likes）,rank?,onReplicate?,onOpen?`；`FeedVideoSkeleton: ratio`；`RankTag: rank,hot?` | 同上 |
| `Masonry` | 瀑布流规范页演示（灵感视频卡片 + MasonryGrid） | — | 同上 |
| `AssetCard` | 资产卡片（资产库文件 / 文件夹专用，区别于任务卡片 `MediaCard`）：上方缩略区（默认 4:3，无背景）+ 下方名称 14 / 副标题 12 两行居中；默认无卡片背景，悬浮时左上角出现复选、右上角出现更多操作（显隐动画同任务卡片），选中后显示 `surface` 卡片背景；`selecting` 时常显复选、点击卡片即切换选中。列表用 `<AutoGrid min={196} max={8} gap={8}>`（卡片自带 8px 内边距）：1440 宽导航展开 4 列、收起 5 列 | `media`，`title`，`badge?`（标题前状态标签，如视频「已拆解」用 `<Tag tone="accent">`；标签 20px 高与标题 20px 行高（`leading-5`）在同一行垂直居中对齐，标签外层须为 `flex` 容器，避免行内元素按文字基线对齐导致标签偏下），`sub`，`actions`（同时用于更多操作与右键菜单），`selected`，`selecting`，`onSelect(on)`，`onOpen`，`ratio?`；拖拽：`dragId`（左键拖动，跟随卡片 50% 透明度 + 缩小 50%，原位置卡片 50% 透明度，Esc 取消），`dragCount?`（多选拖拽角标），`dimmed?`（同组卡片同步半透明），文件夹传 `dropId` + `canDrop?` + `onDropIn` 成为放置目标（经过时 `accent-soft` 高亮） | `ds/assetCards.tsx` |
| `DropZone` / `useAssetDrag` | 资产卡片拖拽的放置区域（如目录树行：经过时 `accent-soft` 高亮，`accept` 过滤非法目标）/ 读取当前拖拽状态 `{ id, over }` | `DropZone: id,accept?,onDrop,className?` | 同上 |
| `AssetFolder` | 资产文件夹图标：`kind: product 商品库 \| human 数字人 \| material 素材库 \| motion 动作参考`，随深 / 浅色主题自动切换 | `kind`，`className?`（默认高 64%） | 同上 |
| `AssetThumb` / `AssetGlyph` / `AssetWave` | 资产缩略：原比例图片 / 视频（按宽高比自适应缩略区的宽或高，不额外显示背景；`video` 显示播放标识；`videoSrc` 取视频首帧）/ 无画面素材（音频、音色）的主题色图形 / 波形 | `AssetThumb: src,videoSrc?,ratio,area?,video?,corner?`（`corner` 画面右下角状态角标，如作品「已关联千川数据」）；`AssetGlyph: tone,shape: square \| circle`；`AssetWave: values` | 同上 |
| `ASSET_TONE` | 资产库根目录主题色：商品库 `--pink` · 数字人 `--blue` · 素材库 `--accent` · 动作参考 `--success`；`text` 用于目录树图标（根目录用面性图标 `variant="solid"`，子文件夹 `Folder` / `FolderOpen` 区分收起 / 打开），`primary` 用于顶栏主操作 `ActionBtn primary` | — | 同上 |
| `ELEMENT_TONE` / `ElementCat` | **元素分类主题色（全系统唯一来源，强制）**：商品 `product` → `pink` · 人物 `character` → `blue` · 场景（背景）`scene` → `success` · 道具 `prop` → `warning` · 文案（口播 / 旁白）`copy` → `violet`。所有模块的元素类型标签、文字高亮、@ 胶囊、图标底色都从这里取，禁止业务代码按分类自写颜色；业务类型先映射到这五类（数字人 → 人物，背景 → 场景，口播 / 旁白 → 文案）。主题紫 `accent` 只用于交互 / 选中态，不作分类色 | 每类：`name` 中文名，`tone`（传给 `Tag tone`），`text` 文字高亮类，`tint` 浅底 + 文字（类型图标底、绑定胶囊），`chip` 描边胶囊（@ 引用），`color` CSS 变量 | `ds/elementTone.ts` |
| `BatchBar` | 批量操作行：列表有选中项时出现在卡片列表顶部（surface 背景，高 48）；左侧全选（含半选态）/ 反选 / 已选中 N 项，右侧图标 + 文字操作（`disabled` 置灰，如多选时的「编辑」），末尾取消选择 | `count`，`total`，`onAll(on)`，`onInvert`，`onClear?`，`actions: BatchAction[]`（`label,icon?,onClick,disabled?,danger?`） | 同上 |

## 表单（项间距 `FIELD_GAP` = 12）
| 组件 | 用途 | 主要参数 | 参考 |
|---|---|---|---|
| `Field` | 输入框 / 下拉 / 多行文本；`value` 变化时同步（可受控）。**弹窗表单统一内嵌标签**：`Modal` / `Drawer` 内未传 `layout` 的 Field 自动为 `inline`；自建弹窗容器用 `<FieldLayout value="inline">` 包裹；显式传 `layout` 始终优先 | `rows?`（多行行数），`layout?: none \| top \| inline \| float \| icon`（默认取 `FieldLayout` 上下文，否则 `top`），`kind: text \| select \| textarea`，`state: default \| focus \| error \| disabled`，`label,value,onChange,options,required,max,error,suffix,format,inputMode` | `ds/forms.tsx` |
| `Check` | 复选框 / 单选（`radio`） | `on,onChange,label,radio,disabled,error` | 同上 |
| `Switch` / `Slider` | 开关 / 滑块 | `on,onChange` / `value,onChange` | 同上 |
| `Upload` / `Transfer` | 文件上传 / 穿梭框 | `disabled,compactDrop,initial` | 同上 |

## 数据展示
| 组件 | 用途 | 参考 |
|---|---|---|
| 表格 | 普通、冻结列、多行、行内编辑四种范式：表头和行之间用细分割线，操作列固定在右侧；复选框用 `Box`。**冻结列**不用竖向分割线，改用动态投影：`ScrollArea onEdge` 判断两侧是否有被遮挡内容，左侧冻结列在 `start` 为 false 时加 `shadow-[var(--shadow-freeze-l)]`，右侧冻结列在 `end` 为 false 时加 `shadow-[var(--shadow-freeze-r)]`（单元格过渡 `transition-[background-color,box-shadow]`）；冻结列单元格加 `data-wheel-skip`，滚轮只在活动列区域触发横向滚动。数据多时底部放分页栏（`Pager`） | `ds/table.tsx` |
| `Pager` | 表格 / 列表底部分页：总页数 ≤ 7 全部展示，较多时保留首尾与当前页前后各 1 页、其余折叠为省略号；当前页主色按钮，其余 ghost，32 × 32 方形。分页栏写法：`<footer className="flex h-14 items-center gap-4 border-t border-line px-4"><Pager className="flex-1" total={n} cur pages onGo /></footer>`。参数：`cur`，`pages`，`onGo`，`total?`（左侧显示「共 N 条」），`className?` | `ds/pager.tsx` |
| 目录树 `TreeRow` / `TreeGroup` | 普通 / 带增删改查 / 带复选框三种范式；`TreeRow` 节点行（行高 36、每级缩进 `TREE_INDENT` 18、展开箭头 + 图标 + 名称 + 尾部操作，`onToggle` 只切换展开；选中只显示 `accent-soft` 背景，无左侧竖条）；`TreeGroup` 子级容器，展开时显示竖向引导线（1px `line-2`，对齐父级展开箭头中心）。`TreeRow: depth,open,expandable,selected,icon,lead,tail,onClick,onToggle`；`TreeGroup: depth`（父级层级） | `ds/tree.tsx` |
| `StepNode` | 步骤条节点（`s: done \| current \| todo \| error`）；两种步骤条范式：仅步骤数（分段条 / 圆点）、紧凑步骤条（顶栏同款） | `ds/steps.tsx` |
| 图表 `LineChart AreaChart BarChart PieChart RoseChart RadarChart ScatterChart CandleChart BoxChart HeatChart GaugeChart GraphChart GeoChart` | 纯 SVG 实现（地理图使用本地预投影地图 `ds/worldMap.ts`），统一坐标轴、`ChartTooltip`、`ChartLegend`；颜色只取 `CHART_COLORS`；K 线涨红跌绿 | `ds/charts.tsx` |

## 加载
| 组件 | 用途 | 参考 |
|---|---|---|
| `Ring` / `ProgressRing` | 局部加载 / 进度环（`value`） | `ds/loading.tsx` |
| `Skeletons` | 骨架屏范式；骨架块使用 `.skeleton` 类 | 同上 |
| 阻断式 Loading / 带工作流程的 Loading | 长任务范式，参考 `Blocking` / `Workflow` | 同上 |

## 弹窗
| 组件 | 用途 | 主要参数 | 参考 |
|---|---|---|---|
| `Modal` | 弹窗（最高层级，遮罩模糊，Esc 关闭，锁定页面滚动；始终按整个视口居中，不按右侧内容区偏移，宽度按栅格列宽规范计算；个别弹窗需固定宽度时传 `width`，覆盖栅格计算且不超过视口宽度 − 48，如爆款拆解「上传视频」600） | `open,onClose,label,size: sm \| md \| lg，variant: panel \| media \| bare，dismissible，width?` | `ds/modal.tsx` |
| `MediaDetail` | **多媒体详情弹窗**（全局通用，视频 / 图片 / 音频 / 音色 / 数字人等所有素材详情统一使用）：固定 `MEDIA.w × MEDIA.h`；左侧深色媒体区（contain 适配任意比例，可选缩略图条）保持不变；右侧 320 详情面板 `bg-surface`，顶部「详细信息 + 关闭」行，中部模块区纵向滚动，底部操作栏固定（上方分割线）。模块自上而下、均按数据选填：① 头部基础信息——标题 18 Bold 最多两行省略，下方 12 `text-fg-3` 元信息（`meta: MediaMeta[]`）——普通节点同行以 · 分隔；时间类信息传 `{ icon, text }`，每项独占一行、前置 14 线性图标（创建类时间 `CalendarDays`「创建于 / 发布于 / 上传于 …」、更新时间 `History`「更新于 …」，未编辑过不显示更新行；时间不得以纯文本节点写入 `meta`）；② 创作者 / 来源微卡片（`source`，`surface-2` 圆角 12：40 圆形头像或特色图标 + 名称 14 Semibold + 附属信息 12 辅助色，可带右侧徽标）；③ 核心数据矩阵（`stats`，数量不限，所有可量化数据——播放 / 点赞 / 清晰度 / 分辨率 / 宽高比例 / 时长等——都放这里；2 列等宽 `surface-2` 数据格自动换行，奇数项时最后一格占满整行；格内首行为无底色 16 图标 + 指标名 12 辅助色同行，下方数值 18 Bold `.num`）；④ 标签流（`tags: MediaTag[]`，类型、文件格式、状态、平台等短标识——如「图片」「JPG」「抖音」「未拆解」——都转为胶囊放这里，不进明细列表；字符串为 `surface-2` 中性胶囊，`{ label, tone }` 为语义色极淡底色胶囊）；描述段落（`desc` + `descLabel`，默认「描述」：视频 / 图片 / 数字人描述等长文本独立成块，12 辅助色小标题 + 13 正文左对齐、`leading-relaxed` 行高，不放进 Key-Value 列表）；可选形象缩略图（`gallery`，4 列 3:4，如数字人衍生形象）；⑤ 辅助明细列表（`details`，只放提取后剩余的短信息，如原始 ID、位置（文件格式归入标签流，不再放这里）；分割线上方隔开的极简 Key-Value：Key 12 辅助色，Value 右对齐常规文本色；为空时整块隐藏）。底部操作栏：次级操作 `actions` 为 secondary 按钮（图标 + 名称；与主操作同排且 ≥ 2 个时收为 40 方形图标按钮，悬浮显示名称），主操作 `primary` 占满剩余宽度、保持最醒目层级。参考组合——视频：标题 + 作者卡片 + 播放 / 点赞 / 时长 / 宽高比例 + 带货 / 平台标签 + 描述 + 收藏 / 在抖音打开 + 复刻；图片：标题 + 分辨率 / 大小 / 宽高比例 + 类型标签 + 收藏 + 下载；音频 / 音色：标题 + 来源卡片 + 时长 + 音色风格标签 + 下载 / 使用；数字人：标题 + 特征标签 + 衍生形象 + 使用 / 编辑 | `open,onClose,label,media,strip?,heading?,title,meta?: MediaMeta[]（ReactNode | {icon: LucideIcon,text}）,source?: MediaSource（name,sub?,avatar?,icon?,badge?）,stats?: MediaStat[]（icon: LucideIcon,label,value）,tags?: MediaTag[]（string | {label,tone?}）,desc?: ReactNode,descLabel?,gallery?: MediaGallery（title,items: {src?,name}[]）,details?: [string, ReactNode][],actions?: MediaAction[]（icon,label,onClick?,disabled?）,primary?: ReactNode`；`fields` 为 `details` 的旧名（已废弃） | `ds/modal.tsx` |
| `ShotDetail` | 带分镜信息的视频详情预览弹窗：外框同 `MediaDetail`（固定 `MEDIA.w × MEDIA.h`，左侧深色媒体区）；右侧 380 信息栏为纵向分区阅读流——标题 + 元信息胶囊 / 分区（标题在上、内容左对齐全宽）/ 按钮。分区四种类型：`text` 段落、`quote` 口播引用、`stats` 等分指标格（骨架：运镜 / 动作 / 节奏）、`slots` 可替换元素清单（创作空间）。内容多、含长文本的分镜 / 片段 / 脚本详情使用；普通素材详情仍用多媒体详情弹窗 `MediaDetail` | `open,onClose,label,media,heading?,title,meta?: ReactNode[],sections: ShotSection[],actions?` | `ds/modal.tsx` |
| `ConfirmModal` | 信息确认弹窗：提示图标标题 + 说明 + 取消 / 确认；仅作信息提示，点击确认即执行（删除类不需要输入 DELETE 二次确认）。删除、离开未保存页面等需确认的操作使用它 | `open`，`onClose`，`onConfirm`（可返回 Promise，按钮显示处理中），`tone?`（默认 danger），`title`，`desc?`，`confirm?`，`cancel?`，`cost?`（设置后确认按钮为影豆扣除按钮 `CreditBtn`） | `ds/modal.tsx` |
| `TipHead` / `TitleHead` / `TabHead` / `ModalBody` / `ModalFoot` | 弹窗标题区（提示 / 标题 / 选项卡）、内容区（内容过长滚动时与下方 `ModalFoot` 保持 24px 外间距）、底部操作区 | — | 同上 |
| `Drawer` | 抽屉：底部按钮左对齐，按主要操作 → 次要操作顺序传入 `ModalFoot`，说明文字放在操作之后。普通 `Modal` 的底部排列不变。 | `side: right \| bottom`，`width?`（右侧抽屉自定义固定宽度） | 同上 |
| `sizeSpec` / `modalWidth()` | 弹窗宽度规范：sm 6 列 · md 9 列 · lg 14 列 · xl 18 列（批量列表编辑） | — | 同上 |

## 信息反馈（全局唯一实现）
在应用根部挂载一次 `<FeedbackHost />`。

| API | 用途 | 参数 |
|---|---|---|
| `toast(text, tone?)` / `toast.success/info/warning/error/loading` | 全局提示：顶部居中，2.4 秒后消失；`loading` 的返回值可以 `.update(text, tone)` 改成结果 | `tone: success \| info \| warning \| error \| loading` |
| `notify({ title, desc?, tone?, avatar?, time?, action? })` | 站内消息：右上角，4.5 秒后消失，悬停时暂停计时 | — |
| `await remind({ title, desc?, confirm?, cancel?, danger? })` | 需确认的提醒：常驻，返回用户的选择（`boolean`） | — |
| `<ActivityCard img tag title desc cta deadline? onCta onClose />` | 活动信息卡片，宽 320；浮层放在右下角，`z = FEEDBACK.z.activity` | — |
| `ToastView` / `NotifyView` / `RemindView` | 静态视图，只用于文档展示 | — |

## 界面范例（`@/aurora-kit/showcase`）
`Canvas`（AI 工作流画板）、`Login`（登录页），以及每个规范页（`Buttons`、`Forms`、`TopBars`、`Feedback`、`Charts` 等）都可以直接挂载，用作内部规范站。
