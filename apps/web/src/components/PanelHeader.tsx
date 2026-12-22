interface Props {
  modeLabel: string;
  taskLabel: string;
  /** What the menu button does here: pause during play, otherwise back to the main menu. */
  menuLabel: string;
  onMenu: () => void;
}

/** The platform strip above the sign: menu, game mode and which task this is. */
export function PanelHeader({ modeLabel, taskLabel, menuLabel, onMenu }: Props) {
  return (
    <header className="panel-brand">
      <button type="button" className="btn-icon-gulf" onClick={onMenu} aria-label={menuLabel}>
        <svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true">
          <path d="M0 1H20M0 7H20M0 13H20" stroke="currentColor" strokeWidth="2.4" />
        </svg>
      </button>
      <span className="panel-mode-label">{modeLabel}</span>
      <span className="panel-seed">{taskLabel}</span>
    </header>
  );
}
