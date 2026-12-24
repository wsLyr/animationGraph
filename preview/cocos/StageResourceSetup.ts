import { Node, resources, sp } from 'cc';
import { STAGE_SPINE_SLOTS } from './resource-catalog';

function loadSkeletonData(loadPath: string): Promise<sp.SkeletonData | null> {
  return new Promise((resolve) => {
    resources.load(loadPath, sp.SkeletonData, (error, data) => {
      resolve(error ? null : data);
    });
  });
}

/**
 * 在预览开始前把 StageRoot 下的 Spine 节点与 resources 里的 SkeletonData 绑好。
 */
export async function prepareStageResources(stageRoot: Node, onLog?: (message: string) => void): Promise<void> {
  for (const slot of STAGE_SPINE_SLOTS) {
    let node = stageRoot.getChildByName(slot.resourceId);
    if (!node) {
      node = new Node(slot.resourceId);
      node.parent = stageRoot;
      onLog?.(`创建节点 ${slot.resourceId}`);
    }

    let skeleton = node.getComponent(sp.Skeleton);
    if (!skeleton) {
      skeleton = node.addComponent(sp.Skeleton);
    }

    if (skeleton.skeletonData) {
      onLog?.(`Spine 已就绪 ${slot.resourceId} (${slot.loadPath})`);
      continue;
    }

    const data = await loadSkeletonData(slot.loadPath);
    if (!data) {
      onLog?.(`无法加载 SkeletonData: resources/${slot.loadPath}`);
      continue;
    }

    skeleton.skeletonData = data;
    skeleton.premultipliedAlpha = true;
    onLog?.(`已绑定 ${slot.resourceId} ← resources/${slot.loadPath}`);
  }
}