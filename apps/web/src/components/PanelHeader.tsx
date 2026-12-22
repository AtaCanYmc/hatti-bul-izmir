interface Props {
  modeLabel: string;
  taskLabel: string;
  onMenu: () => void;
}

export function PanelHeader({ modeLabel, taskLabel, onMenu }: Props) {
  return (
    <header className="panel-brand">
      <div className="panel-brand-left">
        <button type="button" className="btn-icon-gulf" onClick={onMenu} aria-label="Menü">
          ≡
        </button>
        <span className="panel-mode-label">{modeLabel}</span>
      </div>
      <span className="panel-seed">{taskLabel}</span>
    </header>
  );
}
