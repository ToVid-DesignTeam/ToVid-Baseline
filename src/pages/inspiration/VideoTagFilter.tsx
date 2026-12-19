import { Dropdown, TagIcon } from '@/aurora-kit'
import { videoTags, type VideoTag } from './discovery'

export default function VideoTagFilter({ value, onChange }: {
  value: VideoTag
  onChange: (tag: VideoTag) => void
}) {
  return (
    <Dropdown
      label="视频标签"
      icon={<TagIcon size={16} aria-hidden />}
      options={[...videoTags]}
      value={value}
      onChange={tag => {
        const option = videoTags.find(item => item === tag)
        if (option) onChange(option)
      }}
    />
  )
}
