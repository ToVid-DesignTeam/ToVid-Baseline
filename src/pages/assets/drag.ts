/** Native drag payload shared by masonry asset cards and folder-tree drop targets. */
export const ASSET_DRAG_TYPE = 'application/x-aurora-asset-id'

let activeAssetId = ''

export const setActiveAssetDrag = (id: string) => {
  activeAssetId = id
}

export const getActiveAssetDrag = () => activeAssetId
