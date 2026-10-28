import { useState, type ReactNode } from "react";
import {
  Btn,
  Drawer,
  ModalBody,
  ModalFoot,
  SlidersHorizontal,
  TitleHead,
  toast,
} from "@/aurora-kit";
import { MODELS, ModelCard } from "../element/Picker";
import type { Params } from "./data";
import { ParamsPanel, StyleControl } from "./Settings";

const modelByName = (name: string) =>
  MODELS.find((m) => m.name === name) ?? MODELS[0];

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
 * 按钮与抽屉交互同万象智作其他功能（描边纯图标按钮 → 右侧抽屉，以当前设置为草稿，「确定」后生效）。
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
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Params>) => setDraft((d) => ({ ...d, ...p }));
  const show = () => (setDraft(value), setOpen(true));
  // 风格图生成中暂不关闭，避免已扣除影豆的生图任务被中断
  const close = () =>
    busy ? toast.info("风格图生成中，请稍候") : setOpen(false);
  const apply = () => {
    setOpen(false);
    const same =
      draft.model === value.model &&
      draft.ratio === value.ratio &&
      draft.resolution === value.resolution &&
      draft.look?.src === value.look?.src;
    if (same) return;
    onChange(draft);
    toast.success(
      `输出设置已更新：${draft.model} · ${draft.ratio} · ${draft.resolution}`,
    );
  };
  return (
    <>
      <Btn
        v="outline"
        onClick={show}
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
              <ModelCard
                value={modelByName(draft.model).id}
                onChange={(m) => set({ model: m.name })}
              />
            </Group>
            <Group title="参数设置">
              <ParamsPanel drawer value={draft} onChange={set} />
            </Group>
            {withStyle && (
              <Group title="视频风格">
                <StyleControl
                  inline
                  look={draft.look}
                  onLook={(look) => set({ look })}
                  onBusy={setBusy}
                />
              </Group>
            )}
          </div>
        </ModalBody>
        <ModalFoot note="默认带出第一步的选择">
          <Btn v="ghost" onClick={close}>
            取消
          </Btn>
          <Btn onClick={apply} disabled={busy}>
            确定
          </Btn>
        </ModalFoot>
      </Drawer>
    </>
  );
}
