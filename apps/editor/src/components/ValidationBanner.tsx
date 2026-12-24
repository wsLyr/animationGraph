import { useEditorStore } from '../store/editorStore';

export function ValidationBanner() {
  const issues = useEditorStore((state) => state.graphIssues);
  const revalidate = useEditorStore((state) => state.revalidate);

  if (issues.length === 0) {
    return (
      <div className="validation-banner validation-ok">
        <span>配置校验通过</span>
        <button type="button" className="ghost" onClick={revalidate}>
          重新检查
        </button>
      </div>
    );
  }

  return (
    <div className="validation-banner validation-error">
      <strong>{issues.length} 个配置问题</strong>
      <ul>
        {issues.map((issue, index) => (
          <li key={`${issue.path}-${index}`}>
            <code>{issue.path}</code> {issue.message}
          </li>
        ))}
      </ul>
      <button type="button" className="ghost" onClick={revalidate}>
        重新检查
      </button>
    </div>
  );
}