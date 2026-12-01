import { useRef, useState, type ReactNode } from "react";
import {
  Btn,
  Drawer,
  ModalBody,
  SlidersHorizontal,
  TitleHead,
  toast,
} from "@/aurora-kit";
import { ModelCard } from "../element/Picker";
import type { Params } from "./data";
import { CostRow, ParamsPanel, SCRIPT_MODELS, StyleControl, costOf } from "./Settings";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="mb-3 text-[13px] font-semibold text-fg">{title}</h3>
      {children}
    </section>
  );
}

/**
 * 自主创作 · 输出设置（脚本编辑 / 分镜清单 / 资产绑定 / 画板与视频的底部操作栏）：
 * 按钮与抽屉交互同万象智作其他功能（描边纯图标按钮 → 右侧抽屉，点击选项即生效，无取消 / 确定）。
 * 内容为第一步配置的选择模型 / 视频时长（只读）/ 视频比例 / 清晰度 / 视频风格（选择图片、AI 生图、悬浮预览与取消）。
 * withStyle：是否包含视频风格（自主创作 v2 关闭，仅保留选择模型 / 视频时长 / 视频比例 / 清晰度）。
 */
export function OutputSettings({
  value,
  onChange,
  withStyle = true,
}: {
  value: Params;
  onChange: (p: Params) => void;
  withStyle?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // 点击即生效：直接修改当前设置（无草稿 / 确定）；基于最新值合并，异步完成的风格图不会覆盖期间的其他修改
  const latest = useRef(value);
  latest.current = value;
  const set = (p: Partial<Params>) => {
    latest.current = { ...latest.current, ...p };
    onChange(latest.current);
  };
  // 风格图生成中暂不关闭，避免已扣除影豆的生图任务被中断
  const close = () =>
    busy ? toast.info("风格图生成中，请稍候") : setOpen(false);
  return (
    <>
      <Btn
        v="outline"
        onClick={() => setOpen(true)}
        aria-label="输出设置"
        title="输出设置"
        aria-haspopup="dialog"
        className="w-10 px-0"
      >
        <SlidersHorizontal size={16} />
      </Btn>
      <Drawer open={open} onClose={close} side="right" label="输出设置">
        <TitleHead title="输出设置" />
        <ModalBody>
          <div className="space-y-6">
            <Group title="选择模型">
              {/* 选项同第一步生成脚本（与万象画布视频节点一致）：一次最多显示 5.5 个 */}
              <ModelCard
                price
                models={SCRIPT_MODELS}
                maxRows={5.5}
                value={(SCRIPT_MODELS.find((m) => m.name === value.model) ?? SCRIPT_MODELS[0]).id}
                onChange={(m) => set({ model: m.name })}
              />
              <p className="mt-2 text-[12px] leading-5 text-fg-3">请根据画面场景选择模型；若生成后效果不满意，可切换模型重试。</p>
            </Group>
            <Group title="参数设置">
              <ParamsPanel drawer value={value} onChange={set} />
            </Group>
            {withStyle && (
              <Group title="视频风格">
                <StyleControl
                  inline
                  look={value.look}
                  onLook={(look) => set({ look })}
                  onBusy={setBusy}
                />
              </Group>
            )}
            {/* 预计消耗提示：按模型基础价 × 分辨率系数实时计算（同第一步生成脚本） */}
            <div className="rounded-md bg-accent/8 [&>div]:px-4 [&>div]:py-3 [&>div]:text-[13px]">
              <CostRow price={costOf(value)} />
            </div>
          </div>
        </ModalBody>
      </Drawer>
    </>
  );
}
