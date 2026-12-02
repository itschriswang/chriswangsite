import { BIO_TAG, BIO_PARAS, PIPELINE_INTRO } from '../data/content';
import Pipeline from './Pipeline';

export default function Bio() {
  return (
    <section id="bio">
      <div className="canvas matrix bio-matrix">
        <div className="bio-head">
          <h2 className="sec-tag" data-idx="">{BIO_TAG.tag}</h2>
        </div>
        <div className="bio-body">
          {BIO_PARAS.map((p, i) => (
            <p className="bio-text" key={i}>{p}</p>
          ))}
        </div>
      </div>

      <div className="canvas">
        <div className="pipe-head">
          <h2 className="sub-head">{PIPELINE_INTRO.head}</h2>
          <p className="pipe-sub">{PIPELINE_INTRO.sub}</p>
        </div>
        <Pipeline />
      </div>
    </section>
  );
}
