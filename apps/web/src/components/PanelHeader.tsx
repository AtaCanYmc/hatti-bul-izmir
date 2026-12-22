interface Props {
  modeLabel: string;
  taskLabel: string;
  /** What the menu button does here: pause during play, otherwise back to the main menu. */
  menuLabel: string;
  onMenu: () => void;
}

export function PanelHeader({ modeLabel, taskLabel, menuLabel, onMenu }: Props) {
  return (
    <header className="panel-brand">
      <div className="panel-brand-left">
        <button type="button" className="btn-icon-gulf" onClick={onMenu} aria-label={menuLabel}>
          <span aria-hidden="true">≡</span>
        </button>
        <span className="panel-mode-label">{modeLabel}</span>
      </div>
      <span className="panel-seed">{taskLabel}</span>
    </header>
  );
}
