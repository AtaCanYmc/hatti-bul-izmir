import { Dialog } from "./Dialog.js";

interface Props {
  onResume: () => void;
  onAbout: () => void;
  onQuit: () => void;
}

export function PauseDialog({ onResume, onAbout, onQuit }: Props) {
  return (
    <Dialog label="Duraklatıldı" onClose={onResume}>
      <h2>Duraklatıldı</h2>
      <div className="panel-actions-stack">
        <button type="button" className="btn-ink chamfer" onClick={onResume}>
          Devam Et
        </button>
        <button type="button" className="btn-outline" onClick={onAbout}>
          Hakkında ve Veri
        </button>
        <button type="button" className="btn-outline" onClick={onQuit}>
          Ana Menüye Çık
        </button>
      </div>
    </Dialog>
  );
}
