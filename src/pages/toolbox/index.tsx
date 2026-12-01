import { useState } from 'react'
import { Clapperboard, Image as ImageIcon, Mic, Music, Plug, Scissors, Subtitles, WxMotionReplicate, WxRes4K, toast } from '@/aurora-kit'
import HubHome, { type HubEntry } from '@/components/HubHome'
import { navigate, useSubPath } from '@/app/router'
import AiImagePage from './aigc'
import BreakdownPage from './breakdown'
import PluginModal from './collector/PluginModal'
import PluginGuidePage from './collector/Guide'
import ComposePage from './compose'
import ErasePage from './erase'
import HdPage from './hd'
import MotionPage from './motion'
import MusicPage from './music'
import RecordPage from './record'

const MAIN: HubEntry = { id: 'breakdown', title: '爆款拆解', icon: Scissors, desc: '解析爆款视频的脚本、节奏与镜头，一键复刻创作' }

// 次要入口：图标色取功能色令牌，淡渐变与图标主色一致；第 5 个起另起一行（提取动作在第三行最左侧）
const TOOLS: HubEntry[] = [
  { id: 'hd', title: '一键高清', icon: WxRes4K, color: 'text-info', tint: 'var(--info)' },
  { id: 'erase', title: '消除字幕', icon: Subtitles, color: 'text-warning', tint: 'var(--warning)' },
  { id: 'aigc', title: 'AI生图', icon: ImageIcon, color: 'text-pink', tint: 'var(--pink)' },
  { id: 'record', title: '在线录音', icon: Mic, color: 'text-violet', tint: 'var(--violet)' },
  { id: 'motion', title: '动作复刻', icon: WxMotionReplicate, color: 'text-success', tint: 'var(--success)' },
  // 智能配乐：紧随动作复刻
  { id: 'music', title: '智能配乐', icon: Music, color: 'text-blue', tint: 'var(--blue)' },
  // 剪辑合成：同万象智作剪辑合成步骤，独立使用
  { id: 'compose', title: '剪辑合成', icon: Clapperboard, color: 'text-accent', tint: 'var(--accent)' },
  // 采集插件：不进入工具页，点击弹出插件介绍与下载安装弹窗
  { id: 'collector', title: '采集插件', icon: Plug, color: 'text-pink', tint: 'var(--pink)' },
]
/** 第三行剩余的幽灵占位数（已由采集插件填满） */
const PLACEHOLDERS = 0

/**
 * 百宝箱：
 * #/toolbox        一级：工具入口
 * #/toolbox/aigc   AI 生图
 * #/toolbox/hd     一键高清
 * #/toolbox/erase  消除字幕
 * #/toolbox/record 在线录音
 * #/toolbox/motion 提取动作
 * #/toolbox/music  智能配乐
 * #/toolbox/compose 剪辑合成
 * 采集插件：弹窗（PluginModal），无独立路由
 * #/toolbox/plugin-guide 采集插件安装教程（弹窗「安装教程」在新标签页打开）
 */
export default function ToolboxPage() {
  const [sub] = useSubPath()
  const [plugin, setPlugin] = useState(false)
  if (sub === 'breakdown') return <BreakdownPage />
  if (sub === 'aigc') return <AiImagePage />
  if (sub === 'hd') return <HdPage />
  if (sub === 'erase') return <ErasePage />
  if (sub === 'record') return <RecordPage />
  if (sub === 'motion') return <MotionPage />
  if (sub === 'music') return <MusicPage />
  if (sub === 'compose') return <ComposePage />
  if (sub === 'plugin-guide') return <PluginGuidePage />
  return (
    <>
      <HubHome
        brand="百宝箱"
        slogan="一站式创作效率工具"
        main={MAIN}
        tools={TOOLS}
        placeholders={PLACEHOLDERS}
        onOpen={(e) =>
          e.id === 'collector'
            ? setPlugin(true)
            : ['breakdown', 'aigc', 'hd', 'erase', 'record', 'motion', 'music', 'compose'].includes(e.id)
              ? navigate(`toolbox/${e.id}`)
              : toast.info(`${e.title} 即将上线`)
        }
        // 百宝箱不展示最近使用，也不加底部提示；传空节点以替代整个最近使用区
        footer={<></>}
      />
      <PluginModal open={plugin} onClose={() => setPlugin(false)} />
    </>
  )
}
