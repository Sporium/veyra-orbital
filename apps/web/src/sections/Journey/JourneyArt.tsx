import { ArtImage } from '../../components/media/ArtImage';
import { artProps } from '../../content/art';
import { PLATES } from '../../content/journey';
import { CapsuleSvg, ChutesSvg, SpaceportSvg, StationSvg } from './JourneySilhouettes';
import './journey.css';

/**
 * The stage art: code sky, limb, stars, silhouettes and light, all positioned by journeyApply from
 * a JourneyFrame. The same markup is the live stage and each frozen reduced-motion panel.
 * Layers: L0 plates (photo, optional), L1 sky and limb, L2 silhouettes. Mobile hides the
 * secondary layers in CSS (3 layers: plate, silhouette, HUD).
 */
export function JourneyArt({ plates = true, eager }: { plates?: boolean; eager?: boolean }) {
  return (
    <div className="j-art" aria-hidden="true" data-j="root" data-plates={plates ? '' : undefined}>
      <div className="j-sky j-sky--dusk" data-j="sky-dusk" />
      <div className="j-sky j-sky--space" data-j="sky-space" />
      <div className="j-sky j-sky--day" data-j="sky-day" />
      <div className="j-sky j-sky--night" data-j="sky-night" />
      {plates ? (
        <div className="j-plates" data-j="plates">
          {PLATES.map((name, i) => (
            <div key={name} className="j-plate" data-j-plate={i}>
              <ArtImage
                {...artProps(name)}
                alt=""
                sizes="100vw"
                lowPriority={!eager}
                {...(eager ? { priority: false } : {})}
              />
            </div>
          ))}
          <div className="j-scrim" />
        </div>
      ) : null}
      <div className="j-stars" data-j="stars" />
      <div className="j-sun" data-j="sun" />
      <div className="j-planet" data-j="planet">
        <div className="j-planet__dome" data-j="dome" />
        <div className="j-planet__body" />
      </div>
      <div className="j-karman" data-j="karman">
        <span>KÁRMÁN LINE · 100 KM</span>
      </div>
      <div className="j-spaceport" data-j="spaceport">
        <SpaceportSvg />
      </div>
      <div className="j-station" data-j="station">
        <StationSvg />
        <div className="j-reticle" data-j="reticle">
          <i />
        </div>
      </div>
      <div className="j-capsule" data-j="capsule">
        <div className="j-exhaust" data-j="exhaust" />
        <div className="j-capsule__ship" data-j="ship">
          <CapsuleSvg />
          <div className="j-plasma" data-j="plasma" />
        </div>
        <div className="j-chutes" data-j="chutes">
          <ChutesSvg />
        </div>
      </div>
      <div className="j-flash" data-j="flash" />
    </div>
  );
}
