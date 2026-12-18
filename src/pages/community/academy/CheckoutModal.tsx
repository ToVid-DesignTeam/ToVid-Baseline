import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Btn,
  CheckCircle2,
  Copy,
  Download,
  IconBtn,
  Modal,
  ModalBody,
  ModalFoot,
  Ring,
  TitleHead,
  WxLogoMarkDark,
  copyText,
  toast,
} from "@/aurora-kit";
import { useUser } from "@/app/user";
import type { Course } from "./data";
import { makeCertId, makeOrderCode, purchaseCourse, useAcademy } from "./store";

const CHECKOUT_STEPS = ["确认订单", "扫码支付", "支付成功"];

/** 购买流程弹窗（涵盖页面 5 确认订单 → 页面 6 扫码支付 → 页面 7 支付成功） */
export function CheckoutModal({
  course,
  onClose,
  onStartLearning,
  onGoMyCourses,
}: {
  course: Course | null;
  onClose: () => void;
  onStartLearning: (c: Course) => void;
  onGoMyCourses: (c: Course) => void;
}) {
  const lastRef = useRef<Course | null>(course);
  if (course) lastRef.current = course;
  const target = lastRef.current;

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(29 * 60 + 59);

  useEffect(() => {
    if (!course) return;
    setStep(0);
    setVerifying(false);
    setSecondsLeft(29 * 60 + 59);
  }, [course]);

  useEffect(() => {
    if (!course || step !== 1) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [course, step]);

  if (!target) return null;

  const orderId = makeOrderCode(target);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleSimulatePay = () => {
    if (verifying || secondsLeft === 0) return;
    setVerifying(true);
    window.setTimeout(() => {
      purchaseCourse(target.id, orderId);
      setVerifying(false);
      setStep(2);
      toast.success(`已成功开通《${target.title}》`);
    }, 450);
  };

  return (
    <Modal
      open={!!course}
      onClose={onClose}
      size="md"
      label={CHECKOUT_STEPS[step]}
    >
      <TitleHead
        title={CHECKOUT_STEPS[step]}
        right={<IconBtn n="x" label="关闭" onClick={onClose} />}
      />
      <div className="mx-6 mt-4 h-px bg-line" />

      {step === 0 && (
        <ModalBody className="pt-5">
          <div key="confirm" className="anim-fade-up">
            <dl className="divide-y divide-line rounded-lg bg-surface-2 px-5 text-[13px]">
              <OrderRow label="订单编号">
                <span className="num font-bold text-fg">{orderId}</span>
              </OrderRow>
              <OrderRow label="订单类型">
                <span className="font-bold text-fg">购买课程</span>
              </OrderRow>
              <OrderRow label="课程">
                <span className="font-bold text-fg">{target.title}</span>
              </OrderRow>
              <OrderRow label="生效时间">
                <span className="font-bold text-fg">
                  支付成功后立即生效（永久有效）
                </span>
              </OrderRow>
              <div className="flex items-center justify-between gap-4 py-4">
                <dt className="shrink-0 text-[14px] font-bold text-fg">
                  应付金额
                </dt>
                <dd className="num text-[24px] leading-none font-bold text-accent">
                  ¥{target.price.toFixed(2)}
                </dd>
              </div>
            </dl>

            <div className="mt-6">
              <Btn
                v="primary"
                s="lg"
                onClick={() => setStep(1)}
                className="w-full justify-center"
              >
                确认支付
              </Btn>
            </div>

            <p className="mt-3 text-center text-[12px] text-fg-3">
              请确认购买账号无误。购买后权益绑定当前账号,不可转移,不支持退款。
            </p>
          </div>
        </ModalBody>
      )}

      {step === 1 && (
        <ModalBody className="pt-5">
          <div
            key="qrcode"
            className="anim-fade-up flex flex-col items-center text-center"
          >
            <div className="text-[12px] text-fg-3">
              订单编号 <span className="num text-fg-2">{orderId}</span>
            </div>
            <div className="mt-1.5 text-[14px] text-fg-2">
              应付{" "}
              <span className="num text-[22px] font-bold text-accent">
                ¥{target.price}
              </span>
              ，开通《{target.title}》
            </div>

            {/* 白底高对比支付二维码卡片 */}
            <div
              className={`mt-5 rounded-lg bg-white p-5 shadow-[var(--shadow-3)] transition-opacity ${
                secondsLeft === 0 ? "opacity-35" : ""
              }`}
            >
              <AcademyQrCode seed={target.price + target.totalMinutes} />
            </div>

            <div className="mt-4 text-[12px] leading-5 text-fg-3">
              {secondsLeft > 0 ? (
                <p>
                  请在{" "}
                  <span className="num font-semibold text-accent">
                    {mm}:{ss}
                  </span>{" "}
                  内使用微信或支付宝扫码支付。
                </p>
              ) : (
                <p className="text-danger">支付已超时，请关闭后重新下单。</p>
              )}
            </div>

            <div className="mt-5 w-full">
              <Btn
                v="primary"
                s="lg"
                disabled={verifying || secondsLeft === 0}
                onClick={handleSimulatePay}
                className="w-full justify-center"
              >
                {verifying ? (
                  <>
                    <Ring size={16} />
                    正在确认支付状态…
                  </>
                ) : (
                  "模拟扫码支付成功"
                )}
              </Btn>
            </div>
          </div>
        </ModalBody>
      )}

      {step === 2 && (
        <>
          <ModalBody className="pt-7">
            <div
              key="success"
              className="anim-fade-up flex flex-col items-center text-center"
            >
              <span className="grid size-16 place-items-center rounded-full bg-success/15 text-success">
                <CheckCircle2 size={40} />
              </span>
              <h3 className="mt-4 text-[20px] font-bold tracking-[-0.02em] text-fg">
                课程购买成功
              </h3>
              <p className="mt-2 text-[14px] text-fg-2">
                《{target.title}》已加入「我的课程」，随时可按自己的节奏学习。
              </p>

              <div className="mt-5 w-full rounded-md bg-surface-2 p-4 text-left text-[13px] text-fg-2">
                <div className="flex items-center justify-between">
                  <span className="text-fg-3">已解锁内容</span>
                  <span className="num font-semibold text-fg">
                    全部 {target.lessons.length} 节高清课时（
                    {target.durationText}）
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-fg-3">首节推荐</span>
                  <span className="font-medium text-accent">
                    第 01 节 · {target.lessons[0]?.title}
                  </span>
                </div>
              </div>
            </div>
          </ModalBody>
          <ModalFoot>
            <Btn
              v="secondary"
              onClick={() => {
                onClose();
                onGoMyCourses(target);
              }}
            >
              进入我的课程
            </Btn>
            <Btn
              v="primary"
              onClick={() => {
                onClose();
                onStartLearning(target);
              }}
            >
              立即开始学习
              <ArrowRight size={16} />
            </Btn>
          </ModalFoot>
        </>
      )}
    </Modal>
  );
}

const assetPathPrefix = `${import.meta.env.BASE_URL}assets`;
const imgCertGrain = `${assetPathPrefix}/bd996.png`;
const imgAcademyMark = `${assetPathPrefix}/00dfc.png`;
const imgLightTrail = `${assetPathPrefix}/2fd8f.svg`;
const imgCheckBadge = `${assetPathPrefix}/682c4.svg`;
const imgSealRing = `${assetPathPrefix}/0d166.svg`;
const imgCapIcon = `${assetPathPrefix}/6206d.svg`;
const imgCheckRow = `${assetPathPrefix}/2eec0.svg`;

const CERT_W = 607.5;
const CERT_H = 810;

function formatCertDate(ts: number) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}/${m}/${day}`;
}

/** 结业证书查看弹窗（完成全部课时 100% 后可随时查看与保存，内容严格还原 Figma 45:221 成就海报） */
export function CertificateModal({
  course,
  certId,
  onClose,
}: {
  course: Course | null;
  certId?: string;
  onClose: () => void;
}) {
  const user = useUser();
  const academy = useAcademy();
  const lastRef = useRef<Course | null>(course);
  if (course) lastRef.current = course;
  const target = lastRef.current;

  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.82);

  useLayoutEffect(() => {
    if (!course) return;
    const updateScale = () => {
      const availW = stageWrapRef.current?.clientWidth || CERT_W;
      const availH = Math.max(380, window.innerHeight - 216);
      const next = Math.min(1, availW / CERT_W, availH / CERT_H);
      setScale(Math.round(next * 1000) / 1000);
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (stageWrapRef.current) ro.observe(stageWrapRef.current);
    window.addEventListener("resize", updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [course]);

  if (!target) return null;

  const ownedRec = academy.owned[target.id];
  const serial = certId ?? ownedRec?.certId ?? makeCertId(target.id);
  const issuedDate = formatCertDate(ownedRec?.updatedAt ?? Date.now());
  const totalLessons = target.lessons.length;
  const learnerName = user.name || "创作者";

  return (
    <Modal open={!!course} onClose={onClose} width={656} label="官方结业证书">
      <TitleHead
        title="结业认证证书"
        right={<IconBtn n="x" label="关闭" onClick={onClose} />}
      />
      <ModalBody className="pt-4">
        <div ref={stageWrapRef} className="flex w-full justify-center">
          <div
            className="anim-fade-up relative overflow-hidden rounded-lg shadow-[var(--shadow-4)]"
            style={{
              width: Math.round(CERT_W * scale),
              height: Math.round(CERT_H * scale),
            }}
          >
            {/* 原始 607.5 × 810 结业证书海报画布（等比缩放适配不同视口高度） */}
            <div
              className="relative overflow-hidden select-none"
              style={{
                width: CERT_W,
                height: CERT_H,
                backgroundColor: "var(--cert-bg)",
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              {/* 背景光轨与星芒 */}
              <div className="pointer-events-none absolute top-0 left-0 h-[810px] w-[607.5px]">
                <img alt="" className="block max-w-none" src={imgLightTrail} />
              </div>

              {/* 径向与底部暗角遮罩 */}
              <div
                aria-hidden
                className="pointer-events-none absolute top-0 left-0 h-[810px] w-[607.5px]"
                style={{ backgroundImage: "var(--cert-vignette)" }}
              />

              {/* 左上角噪点纹理层 */}
              <div className="pointer-events-none absolute top-0 left-0 h-[810px] w-[607.5px] overflow-hidden opacity-[0.09]">
                <img
                  alt=""
                  className="absolute top-0 left-0 h-[20%] w-[26.67%] max-w-none"
                  src={imgCertGrain}
                />
              </div>

              {/* 顶部祝贺标题区 */}
              <div className="absolute top-[48.5px] left-[48.6px] flex w-[510.3px] flex-col items-start">
                <div className="relative h-[34.425px] w-full shrink-0">
                  <div
                    className="inline-flex h-[34.425px] items-center gap-[8.1px] rounded-full border pl-[8.1px] pr-[16.2px]"
                    style={{
                      backgroundColor: "var(--cert-badge-bg)",
                      borderColor: "var(--cert-badge-border)",
                      borderWidth: "1.013px",
                    }}
                  >
                    <div
                      className="grid size-[22.275px] shrink-0 place-items-center rounded-full"
                      style={{ backgroundImage: "var(--cert-badge-check)" }}
                    >
                      <img
                        alt=""
                        className="block max-w-none"
                        src={imgCheckBadge}
                      />
                    </div>
                    <p
                      className="font-['Noto_Sans_SC:Medium'] text-[15.188px] leading-[22.781px] font-medium tracking-[2.1263px] whitespace-nowrap"
                      style={{ color: "var(--cert-badge-text)" }}
                    >
                      课程已完成
                    </p>
                  </div>
                </div>

                <div className="flex w-full flex-col items-start pt-[26.35px]">
                  <p className="font-['Noto_Sans_SC:Black'] text-[72px] leading-[87.48px] font-black tracking-[-0.81px] whitespace-nowrap text-white">
                    恭喜你，
                  </p>
                  <div className="relative h-[87.075px] w-full shrink-0">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute top-0 left-0 flex w-[510.3px] flex-col items-start blur-[26.325px]"
                    >
                      <p
                        className="font-['Noto_Sans_SC:Black'] text-[81px] leading-[87.48px] font-black tracking-[-0.81px] whitespace-nowrap"
                        style={{ color: "var(--cert-title-glow)" }}
                      >
                        完成学习！
                      </p>
                    </div>
                    <div className="absolute top-[-15.39px] left-0 h-[117.45px] w-[400.95px]">
                      <p
                        className="absolute top-[5.06px] left-0 bg-clip-text font-['Noto_Sans_SC:Black'] text-[72px] leading-[87.48px] font-black tracking-[-0.81px] whitespace-nowrap text-transparent"
                        style={{ backgroundImage: "var(--cert-title-grad)" }}
                      >
                        完成学习！
                      </p>
                    </div>
                  </div>
                </div>

                <p className="font-['Noto_Sans_SC:Regular'] text-[20.25px] leading-[30.375px] font-normal whitespace-nowrap text-white/72">
                  <span>从灵感到成片，你已完成全部 </span>
                  <span className="font-['Noto_Sans_SC:Bold'] font-semibold text-white">
                    {totalLessons}
                  </span>
                  <span> 节课程</span>
                </p>
              </div>

              {/* 中部学员与完成课程成就信息区 */}
              <div className="absolute top-[439.5px] left-[48.6px] flex w-[510.3px] flex-col items-start">
                <div className="flex w-full items-start justify-between">
                  <div className="flex max-w-[380px] min-w-0 flex-col items-start">
                    <p className="font-['Noto_Sans_SC:Medium'] text-[15.188px] leading-[22.781px] font-medium tracking-[3.0375px] whitespace-nowrap text-white/50">
                      学员
                    </p>
                    <div className="w-full pt-[4.05px]">
                      <div className="h-[74.925px] w-full overflow-hidden">
                        <p
                          className="truncate bg-clip-text font-['Noto_Sans_SC:Black'] text-[64.8px] leading-[74.52px] font-black whitespace-nowrap text-transparent"
                          style={{ backgroundImage: "var(--cert-name-grad)" }}
                        >
                          {learnerName}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 右侧认证徽章 CompletionSeal */}
                  <div className="relative h-[105.3px] w-[109.35px] shrink-0">
                    <div className="absolute top-[-4.05px] left-0 size-[109.35px]">
                      <div
                        aria-hidden
                        className="absolute top-[12.15px] left-[12.15px] size-[85.05px] rounded-full blur-[24.3px]"
                        style={{ backgroundColor: "var(--cert-seal-glow)" }}
                      />
                      <div className="absolute top-0 left-0 flex size-[109.35px] items-center justify-center">
                        <div className="-rotate-90">
                          <img
                            alt=""
                            className="block max-w-none"
                            src={imgSealRing}
                          />
                        </div>
                      </div>
                      <div
                        className="absolute top-[19.24px] left-[19.24px] grid size-[70.875px] place-items-center overflow-hidden rounded-full shadow-[var(--cert-seal-ring)]"
                        style={{ backgroundImage: "var(--cert-seal-bg)" }}
                      >
                        <img
                          alt=""
                          className="block max-w-none"
                          src={imgCapIcon}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex h-[43.25px] w-full flex-col items-start pt-[20.25px]">
                  <p className="font-['Noto_Sans_SC:Medium'] text-[15.188px] leading-[22.781px] font-medium tracking-[3.0375px] whitespace-nowrap text-white/50">
                    完成课程
                  </p>
                </div>

                <div className="w-full pt-[6.075px]">
                  <p
                    className="truncate font-['Noto_Sans_SC:Bold'] text-[29.363px] leading-[39.639px] font-bold whitespace-nowrap text-white"
                    title={`《${target.title}》`}
                  >
                    《{target.title}》
                  </p>
                </div>

                <div className="flex h-[45.2px] w-full items-center gap-[16.2px] pt-[16.2px]">
                  <div className="flex shrink-0 items-center gap-[10.125px]">
                    <div
                      className="grid size-[24.3px] shrink-0 place-items-center rounded-full"
                      style={{ backgroundImage: "var(--cert-done-check)" }}
                    >
                      <img
                        alt=""
                        className="block max-w-none"
                        src={imgCheckRow}
                      />
                    </div>
                    <p className="font-['Noto_Sans_SC:Medium'] text-[19.238px] leading-[28.856px] font-medium whitespace-nowrap text-white/90">
                      <span>已完成全部 </span>
                      <span className="font-['Noto_Sans_SC:Bold'] font-bold text-white">
                        {totalLessons}
                      </span>
                      <span> 节学习</span>
                    </p>
                  </div>

                  <div className="h-[1.013px] min-w-px flex-1 bg-gradient-to-r from-white/25 to-transparent" />

                  <div className="flex shrink-0 items-baseline gap-1 font-['JetBrains_Mono:Medium'] text-[17.213px] leading-[25.819px] font-medium whitespace-nowrap">
                    <span style={{ color: "var(--cert-count-cyan)" }}>
                      {totalLessons}
                    </span>
                    <span className="text-white/45">/</span>
                    <span className="text-white/45">{totalLessons}</span>
                  </div>
                </div>
              </div>

              {/* 底部学院品牌与颁发日期 / 证书编号 */}
              <div className="absolute top-[709.76px] left-[48.6px] flex w-[510.3px] items-center justify-between border-t border-white/10 pt-[16.2px]">
                <div className="flex shrink-0 items-center gap-[8px]">
                  <div className="relative size-[24px] shrink-0 overflow-hidden rounded-xs">
                    <img
                      alt=""
                      className="size-full max-w-none object-cover"
                      src={imgAcademyMark}
                    />
                  </div>
                  <p className="font-['Noto_Sans_SC:Bold'] text-[17.213px] leading-[25.819px] font-bold tracking-[0.6885px] whitespace-nowrap text-white/88">
                    万象拓影 · 学院
                  </p>
                </div>

                <dl className="grid shrink-0 grid-cols-[auto_auto] items-center gap-x-[12.15px] gap-y-[7.09px]">
                  <dt className="font-['Noto_Sans_SC:Regular'] text-[13.163px] leading-[13.163px] font-normal whitespace-nowrap text-white/42">
                    颁发日期
                  </dt>
                  <dd className="font-['JetBrains_Mono:Regular'] text-[13.163px] leading-[13.163px] font-normal whitespace-nowrap text-white/62">
                    {issuedDate}
                  </dd>
                  <dt className="font-['Noto_Sans_SC:Regular'] text-[13.163px] leading-[13.163px] font-normal whitespace-nowrap text-white/42">
                    证书编号
                  </dt>
                  <dd className="flex items-center leading-[13.163px]">
                    <button
                      type="button"
                      onClick={() => copyText(serial, "证书编号已复制")}
                      title="点击复制证书编号"
                      className="flex cursor-pointer items-center p-0 font-['JetBrains_Mono:Regular'] text-[13.163px] leading-[13.163px] font-normal whitespace-nowrap text-white/62 transition-colors hover:text-white"
                    >
                      <span>{serial}</span>
                    </button>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </ModalBody>
      <ModalFoot
        note={
          <button
            type="button"
            onClick={() => copyText(serial, "证书编号已复制")}
            className="inline-flex items-center gap-1 text-fg-3 transition-colors hover:text-accent"
          >
            <span>证书编号：{serial}</span>
            <Copy size={16} className="scale-75" />
          </button>
        }
      >
        <Btn v="ghost" onClick={onClose}>
          关闭
        </Btn>
        <Btn
          v="primary"
          onClick={() => {
            toast.success(`《${target.title}》结业证书已保存至本地下载队列`);
            onClose();
          }}
        >
          <Download size={16} />
          保存高清证书
        </Btn>
      </ModalFoot>
    </Modal>
  );
}

function OrderRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <dt className="shrink-0 text-fg-3">{label}</dt>
      <dd className="min-w-0 text-right text-fg-2">{children}</dd>
    </div>
  );
}

/** 确定性演示支付二维码矩阵（白底深色码点 + 品牌中心标识） */
function AcademyQrCode({ seed }: { seed: number }) {
  const n = 23;
  let s = 20260801 + seed * 97;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const isFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  const isCenter = (x: number, y: number) =>
    x >= 8 && x <= 14 && y >= 8 && y <= 14;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!isFinder(x, y) && !isCenter(x, y) && rand() < 0.52)
        d += `M${x} ${y}h1v1h-1z`;
    }
  }
  for (const [x, y] of [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ]) {
    d += `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  }
  return (
    <div
      role="img"
      aria-label="课程支付演示二维码"
      className="relative size-40"
    >
      <svg
        viewBox={`0 0 ${n} ${n}`}
        shapeRendering="crispEdges"
        aria-hidden
        className="size-full text-black"
      >
        <path d={d} fill="currentColor" fillRule="evenodd" />
      </svg>
      <span className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xs bg-white">
        <WxLogoMarkDark size={24} />
      </span>
    </div>
  );
}
