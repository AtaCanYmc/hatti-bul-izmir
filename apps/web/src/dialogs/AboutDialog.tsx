import type { World } from "../game/world.js";
import { IZMIR_LAND_OSM_TIMESTAMP } from "../data/izmirCoastline.js";
import { Dialog } from "./Dialog.js";

const retrievedDate = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "long" });

/** The day a source was retrieved for this data package, or null if the record has no valid date. */
function retrievedOn(fetchedAt: string): string | null {
  const t = Date.parse(fetchedAt);
  return Number.isNaN(t) ? null : retrievedDate.format(t);
}

export function AboutDialog({ world, storyMode, onClose }: { world: World; storyMode: boolean; onClose: () => void }) {
  return (
    <Dialog label="Hakkında ve Veri" onClose={onClose}>
      <h2>Hakkında ve Veri</h2>
      <p>
        <strong>HATTI BUL: İzmir</strong>, İzmir toplu taşıma ağını rota bulmacasına dönüştüren bağımsız bir açık
        kaynak prototiptir.
      </p>
      <p>
        İzmir Büyükşehir Belediyesi, ESHOT, İzmir Metro A.Ş., Tram İzmir, İZBAN veya İZDENİZ&apos;in resmî
        uygulaması değildir.
      </p>
      <p>Kullanılan açık veriler ilgili kaynak kurumlara aittir; veriler eksik, gecikmeli veya değişmiş olabilir.</p>
      <h3>Veri kaynakları</h3>
      <ul className="source-list">
        {world.snapshot.provenance.map((src) => (
          <li key={src.sourceId}>
            <a href={src.url} target="_blank" rel="noopener noreferrer">
              {src.publisher}
            </a>{" "}
            · Lisans:{" "}
            <a href={src.licenseUrl} target="_blank" rel="noopener noreferrer">
              {src.licenseId}
            </a>
            {retrievedOn(src.fetchedAt) && <> · Alındı: {retrievedOn(src.fetchedAt)}</>}
          </li>
        ))}
      </ul>
      <p className="map-source">
        Harita:{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © OpenStreetMap katkıcıları
        </a>{" "}
        · Kıyı çizgisi · Lisans:{" "}
        <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener noreferrer">
          ODbL-1.0
        </a>
        {retrievedOn(IZMIR_LAND_OSM_TIMESTAMP) && <> · Alındı: {retrievedOn(IZMIR_LAND_OSM_TIMESTAMP)}</>}
      </p>
      {storyMode && (
        <p className="muted-note">
          İzmir&apos;in Bir Günü&apos;ndeki kişiler, portreler ve hikâyeler kurgudur; gerçek kişileri anlatmaz.
          Duraklar ve hatlar yukarıdaki verilerden gelir.
        </p>
      )}
      <p className="muted-note">
        İZBAN sürelerinin çoğu, kaynaktaki resmî istasyon mesafelerinden tahmin edilir. Alsancak, Halkapınar&apos;dan
        ayrılan kısa kol olarak gösterilir. Vapur süreleri yöne göre tarifeden alınır, bu yüzden gidiş ve dönüş farklı
        olabilir.
      </p>
      <p className="muted-note">
        Sürüm {__APP_VERSION__} · Veri paketi: {world.graph.datasetVersion} · Süreler tahmini oyun maliyetidir; canlı
        sefer veya navigasyon verisi değildir. Harita oluşturucu: MapLibre GL JS (BSD-3-Clause).{" "}
        <a href="THIRD_PARTY_LICENSES.txt" target="_blank" rel="noopener noreferrer">
          Açık kaynak lisansları
        </a>
      </p>
      <button type="button" className="btn-ink" onClick={onClose}>
        Kapat
      </button>
    </Dialog>
  );
}
