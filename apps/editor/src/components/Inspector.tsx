import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  playSoundParamsSchema,
  playSpineParamsSchema,
  spawnEffectParamsSchema,
  tweenParamsSchema,
  TWEEN_EASING_OPTIONS,
  waitParamsSchema,
} from '@animation-graph/schema';
import { useEditorStore } from '../store/editorStore';

const inspectorSchema = z.object({
  label: z.string().min(1, '名称不能为空'),
  resourceId: z.string().optional(),
  animation: z.string().optional(),
  duration: z.coerce.number().nonnegative().optional(),
  volume: z.coerce.number().min(0).max(1).optional(),
  loop: z.boolean().optional(),
  waitComplete: z.boolean().optional(),
  mode: z.enum(['time', 'event']).optional(),
  event: z.string().optional(),
  then: z.string().optional(),
  timelineDuration: z.coerce.number().positive().optional(),
  targetId: z.string().optional(),
  easing: z.string().optional(),
  posX: z.union([z.coerce.number(), z.literal('')]).optional(),
  posY: z.union([z.coerce.number(), z.literal('')]).optional(),
  posZ: z.union([z.coerce.number(), z.literal('')]).optional(),
  scaleX: z.union([z.coerce.number(), z.literal('')]).optional(),
  scaleY: z.union([z.coerce.number(), z.literal('')]).optional(),
  scaleZ: z.union([z.coerce.number(), z.literal('')]).optional(),
  rotX: z.union([z.coerce.number(), z.literal('')]).optional(),
  rotY: z.union([z.coerce.number(), z.literal('')]).optional(),
  rotZ: z.union([z.coerce.number(), z.literal('')]).optional(),
});

type InspectorValues = z.infer<typeof inspectorSchema>;

function vecFromForm(x: unknown, y: unknown, z: unknown): { x?: number; y?: number; z?: number } | undefined {
  const pick = (v: unknown): number | undefined => (v === '' || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v));
  const px = pick(x);
  const py = pick(y);
  const pz = pick(z);
  if (px === undefined && py === undefined && pz === undefined) return undefined;
  return { x: px, y: py, z: pz };
}

export function Inspector() {
  const graph = useEditorStore((state) => state.graph);
  const selectedNodeId = useEditorStore((state) => state.selectedNodeId);
  const updateNode = useEditorStore((state) => state.updateNode);
  const updateNodeParams = useEditorStore((state) => state.updateNodeParams);
  const node = graph.nodes.find((item) => item.id === selectedNodeId) ?? null;

  const form = useForm<InspectorValues>({
    resolver: zodResolver(inspectorSchema),
    defaultValues: { label: '' },
  });

  useEffect(() => {
    if (!node) {
      return;
    }
    form.reset({
      label: node.label,
      resourceId: String(node.params.resourceId ?? ''),
      animation: String(node.params.animation ?? ''),
      duration: Number(node.params.duration ?? 0),
      volume: Number(node.params.volume ?? 1),
      loop: Boolean(node.params.loop),
      waitComplete: node.params.waitComplete !== false,
      mode: node.params.mode === 'event' ? 'event' : 'time',
      event: String(node.params.event ?? ''),
      then: String(node.params.then ?? ''),
      timelineDuration: Number(node.params.duration ?? 3.5),
      targetId: String(node.params.targetId ?? ''),
      easing: String(node.params.easing ?? 'sineOut'),
      posX: (node.params.position as { x?: number } | undefined)?.x ?? '',
      posY: (node.params.position as { y?: number } | undefined)?.y ?? '',
      posZ: (node.params.position as { z?: number } | undefined)?.z ?? '',
      scaleX: (node.params.scale as { x?: number } | undefined)?.x ?? '',
      scaleY: (node.params.scale as { y?: number } | undefined)?.y ?? '',
      scaleZ: (node.params.scale as { z?: number } | undefined)?.z ?? '',
      rotX: (node.params.eulerAngles as { x?: number } | undefined)?.x ?? '',
      rotY: (node.params.eulerAngles as { y?: number } | undefined)?.y ?? '',
      rotZ: (node.params.eulerAngles as { z?: number } | undefined)?.z ?? '',
    });
  }, [form, node, node?.params, node?.label]);

  if (!node) {
    return (
      <aside className="panel right-panel">
        <h2>属性</h2>
        <p className="muted">选中一个节点后编辑参数。</p>
      </aside>
    );
  }

  const resources = graph.resources.filter((resource) => {
    if (node.type === 'PlaySpine') return resource.kind === 'spine';
    if (node.type === 'PlaySound') return resource.kind === 'sound';
    if (node.type === 'SpawnEffect') return resource.kind === 'effect';
    return true;
  });
  const selectedResource = graph.resources.find((resource) => resource.id === form.watch('resourceId'));

  const onSubmit = form.handleSubmit((values) => {
    updateNode(node.id, { label: values.label });
    if (node.type === 'PlaySpine') {
      updateNodeParams(node.id, playSpineParamsSchema.parse({
        resourceId: values.resourceId ?? '',
        animation: values.animation ?? '',
        loop: Boolean(values.loop),
        waitComplete: Boolean(values.waitComplete),
        duration: values.duration ?? 1,
      }));
    } else if (node.type === 'PlaySound') {
      updateNodeParams(node.id, playSoundParamsSchema.parse({
        resourceId: values.resourceId ?? '',
        waitComplete: Boolean(values.waitComplete),
        duration: values.duration ?? 0.6,
        volume: values.volume ?? 1,
      }));
    } else if (node.type === 'SpawnEffect') {
      updateNodeParams(node.id, spawnEffectParamsSchema.parse({
        resourceId: values.resourceId ?? '',
        duration: values.duration ?? 1,
        waitComplete: Boolean(values.waitComplete),
      }));
    } else if (node.type === 'Wait') {
      updateNodeParams(node.id, waitParamsSchema.parse({
        mode: values.mode ?? 'time',
        duration: values.duration ?? 0.5,
        event: values.event ?? '',
      }));
    } else if (node.type === 'Sequence' || node.type === 'Parallel') {
      updateNodeParams(node.id, { then: values.then ?? '' });
    } else if (node.type === 'Timeline') {
      updateNodeParams(node.id, { duration: values.timelineDuration ?? 3.5 });
    } else if (node.type === 'Tween') {
      updateNodeParams(
        node.id,
        tweenParamsSchema.parse({
          targetId: values.targetId ?? '',
          duration: values.duration ?? 0.5,
          easing: values.easing ?? 'sineOut',
          waitComplete: Boolean(values.waitComplete),
          position: vecFromForm(values.posX, values.posY, values.posZ),
          scale: vecFromForm(values.scaleX, values.scaleY, values.scaleZ),
          eulerAngles: vecFromForm(values.rotX, values.rotY, values.rotZ),
        }),
      );
    }
  });

  return (
    <aside className="panel right-panel">
      <h2>属性</h2>
      <form className="inspector-form" onSubmit={onSubmit}>
        <label>
          节点 ID
          <input value={node.id} readOnly />
        </label>
        <label>
          类型
          <input value={node.type} readOnly />
        </label>
        <label>
          名称
          <input {...form.register('label')} />
        </label>

        {(node.type === 'PlaySpine' || node.type === 'PlaySound' || node.type === 'SpawnEffect') && (
          <label>
            资源
            <select {...form.register('resourceId')}>
              <option value="">未选择</option>
              {resources.map((resource) => (
                <option key={resource.id} value={resource.id}>
                  {resource.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {node.type === 'PlaySpine' && (
          <>
            <label>
              动画
              <select {...form.register('animation')}>
                <option value="">未选择</option>
                {(selectedResource?.animations ?? []).map((animation) => (
                  <option key={animation} value={animation}>
                    {animation}
                  </option>
                ))}
              </select>
            </label>
            <label className="checkbox">
              <input type="checkbox" {...form.register('loop')} />
              循环
            </label>
          </>
        )}

        {(node.type === 'PlaySpine' ||
          node.type === 'PlaySound' ||
          node.type === 'SpawnEffect' ||
          node.type === 'Tween' ||
          node.type === 'Wait') && (
          <label>
            时长（秒）
            <input type="number" step="0.1" {...form.register('duration')} />
          </label>
        )}

        {node.type === 'Tween' && (
          <>
            <label>
              目标节点（StageRoot 下）
              <input {...form.register('targetId')} placeholder="spine.boss.main" />
            </label>
            <label>
              Easing
              <select {...form.register('easing')}>
                {TWEEN_EASING_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="inspector-fieldset">
              <legend>位置 position（留空表示不改该轴）</legend>
              <div className="vec3-row">
                <input type="number" step="1" placeholder="x" {...form.register('posX')} />
                <input type="number" step="1" placeholder="y" {...form.register('posY')} />
                <input type="number" step="1" placeholder="z" {...form.register('posZ')} />
              </div>
            </fieldset>
            <fieldset className="inspector-fieldset">
              <legend>缩放 scale</legend>
              <div className="vec3-row">
                <input type="number" step="0.1" placeholder="x" {...form.register('scaleX')} />
                <input type="number" step="0.1" placeholder="y" {...form.register('scaleY')} />
                <input type="number" step="0.1" placeholder="z" {...form.register('scaleZ')} />
              </div>
            </fieldset>
            <fieldset className="inspector-fieldset">
              <legend>旋转 eulerAngles（度）</legend>
              <div className="vec3-row">
                <input type="number" step="1" placeholder="x" {...form.register('rotX')} />
                <input type="number" step="1" placeholder="y" {...form.register('rotY')} />
                <input type="number" step="1" placeholder="z" {...form.register('rotZ')} />
              </div>
            </fieldset>
          </>
        )}

        {node.type === 'PlaySound' && (
          <label>
            音量
            <input type="number" step="0.1" min="0" max="1" {...form.register('volume')} />
          </label>
        )}

        {(node.type === 'PlaySpine' ||
          node.type === 'PlaySound' ||
          node.type === 'SpawnEffect' ||
          node.type === 'Tween') && (
          <label className="checkbox">
            <input type="checkbox" {...form.register('waitComplete')} />
            等待播放完成
          </label>
        )}

        {node.type === 'Wait' && (
          <>
            <label>
              等待方式
              <select {...form.register('mode')}>
                <option value="time">等待时间</option>
                <option value="event">等待事件</option>
              </select>
            </label>
            <label>
              事件名
              <input {...form.register('event')} placeholder="lottery_result" />
            </label>
          </>
        )}

        {(node.type === 'Sequence' || node.type === 'Parallel') && (
          <label>
            完成后进入
            <select {...form.register('then')}>
              <option value="">无</option>
              {graph.nodes
                .filter((item) => item.id !== node.id)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
            </select>
          </label>
        )}

        {node.type === 'Timeline' && (
          <label>
            时间轴总时长
            <input type="number" step="0.1" {...form.register('timelineDuration')} />
          </label>
        )}

        {form.formState.errors.label ? <p className="error">{form.formState.errors.label.message}</p> : null}
        <button type="submit">应用参数</button>
      </form>
    </aside>
  );
}
