/** 第103弾（クジラ類）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['shironagasu', 'nagasukujira', 'minkukujira', 'katsuokujira', 'kokukujira', 'semikujira', 'hokkyokukujira', 'tsuchikujira', 'akabokujira', 'komakkou', 'okigondou', 'semiiruka', 'maiiruka', 'sujiiruka', 'nezumiiruka'],
  beh: {
    shironagasu: ['cruise', 0.18, { burst: 2, every: 90, layer: [0.2, 0.9], events: ['breathe'] }],
    nagasukujira: ['cruise', 0.18, { burst: 2, every: 90, layer: [0.2, 0.9], events: ['breathe'] }],
    minkukujira: ['cruise', 0.35, { burst: 2.5, every: 60, layer: [0.3, 0.9], events: ['breathe'] }],
    katsuokujira: ['cruise', 0.35, { burst: 2.5, every: 60, layer: [0.3, 0.9], events: ['breathe'] }],
    kokukujira: ['cruise', 0.22, { burst: 2, every: 60, layer: [0.05, 0.9], events: ['breathe', 'leap'], leapH: 0.3 }],
    semikujira: ['cruise', 0.15, { burst: 2, every: 90, layer: [0.3, 0.9], events: ['breathe'] }],
    hokkyokukujira: ['cruise', 0.15, { burst: 2, every: 90, layer: [0.3, 0.9], events: ['breathe'] }],
    tsuchikujira: ['cruise', 0.3, { burst: 2, every: 90, layer: [0.1, 0.9], events: ['breathe'] }],
    akabokujira: ['cruise', 0.3, { burst: 2, every: 90, layer: [0.1, 0.9], events: ['breathe'] }],
    komakkou: ['cruise', 0.25, { burst: 2, every: 90, layer: [0.3, 0.95], events: ['breathe'] }],
    okigondou: ['cruise', 0.7, { burst: 3, every: 40, layer: [0.2, 0.95], events: ['breathe', 'leap'], leapH: 0.5, pair: true, hunt: 60 }],
    semiiruka: ['cruise', 1.4, { burst: 3, every: 22, layer: [0.3, 0.95], events: ['breathe', 'leap'], leapH: 0.9, pair: true, hunt: 60 }],
    maiiruka: ['cruise', 1.4, { burst: 3, every: 22, layer: [0.3, 0.95], events: ['breathe', 'leap'], leapH: 0.9, pair: true, hunt: 60 }],
    sujiiruka: ['cruise', 1.4, { burst: 3, every: 22, layer: [0.3, 0.95], events: ['breathe', 'leap'], leapH: 0.9, pair: true, hunt: 60 }],
    nezumiiruka: ['cruise', 1.0, { burst: 2.5, every: 40, layer: [0.2, 0.9], events: ['breathe'] }],
  },
  will: { shironagasu: 'shachi', nagasukujira: 'shachi', minkukujira: 'shachi', katsuokujira: 'shachi', kokukujira: 'shachi', semikujira: 'shachi', hokkyokukujira: 'shachi', tsuchikujira: 'shachi', akabokujira: 'shachi', komakkou: 'shachi', okigondou: 'shachi' },
};
