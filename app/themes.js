(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VanotchThemes = factory();
})(globalThis, function () {
  return Object.freeze({
    glasses: {
      name:'Specs',subtitle:'Bright-eyed & kind',color:'#ffe5c6',notchScale:.8,mouth:{x:145,y:40,width:42,height:27},
      drawing:`<g class="live-brows" fill="none" stroke="#f4bd55" stroke-width="3" stroke-linecap="round"><path d="M88 5q10-7 20-5M224 0q10-2 20 5"/></g><g class="live-eyes"><ellipse cx="111" cy="36" rx="32" ry="23" fill="#fff1d7"/><ellipse cx="221" cy="36" rx="32" ry="23" fill="#fff1d7"/><g class="live-gaze" fill="#242321"><ellipse cx="121" cy="36" rx="13" ry="17"/><ellipse cx="211" cy="36" rx="13" ry="17"/></g></g><g fill="none" stroke-width="6"><ellipse cx="111" cy="36" rx="36" ry="24" stroke="#ef6850"/><ellipse cx="221" cy="36" rx="36" ry="24" stroke="#77b4a2"/><path d="M147 36q19-12 38 0" stroke="#77b4a2"/></g><path class="live-mouth" d="M157 56q9 12 18 0" fill="none" stroke="#f88f74" stroke-width="4" stroke-linecap="round"/>`
    },
    grumpy: {
      name: 'The Yappers', subtitle: 'Grumpy, but caring', color: '#ffc514', mouth: { x: 142, y: 41, width: 48, height: 24 },
      drawing: `<defs><clipPath id="grumpy-eye-left"><path d="M83 21Q113 18 145 30C141 66 88 63 83 21Z"/></clipPath><clipPath id="grumpy-eye-right"><path d="M187 30Q219 18 249 21C244 63 191 66 187 30Z"/></clipPath></defs><g class="grumpy-eyes" stroke="#201b10" stroke-width="2.6" stroke-linejoin="round"><path d="M83 21Q113 18 145 30C141 66 88 63 83 21ZM187 30Q219 18 249 21C244 63 191 66 187 30Z" fill="#fffdf5"/><g fill="#101313" stroke="none"><g clip-path="url(#grumpy-eye-left)"><ellipse class="grumpy-gaze" cx="116" cy="27" rx="26" ry="23"/></g><g clip-path="url(#grumpy-eye-right)"><ellipse class="grumpy-gaze" cx="216" cy="27" rx="26" ry="23"/></g></g><path d="M82 21Q113 18 145 30M187 30Q219 18 250 21" fill="none" stroke-width="3.5" stroke-linecap="round"/></g><g class="grumpy-glint" fill="#fff" opacity=".18"><ellipse cx="102" cy="29" rx="2.8" ry="4"/><ellipse cx="203" cy="29" rx="2.8" ry="4"/></g><path class="grumpy-frown" d="M153 55q13-16 26 0" fill="none" stroke="#201b10" stroke-width="3.4" stroke-linecap="round"/>`
    },
    sky: {
      name: 'Sky', subtitle: 'Bright blue with a little side-eye', color: '#34b3f5', ink: '#071d2d',
      mouth: { x: 144, y: 33, width: 44, height: 29 },
      speakingMouth: '<path class="speaking-mouth" d="M157 47Q166 43 175 47Q166 61 157 47Z" fill="#080b0d"/>',
      drawing: `<defs><clipPath id="sky-eyes"><circle cx="116" cy="35" r="24"/><circle cx="216" cy="35" r="24"/></clipPath></defs>
      <g class="live-eyes" clip-path="url(#sky-eyes)"><g fill="#fffdf9"><circle cx="116" cy="35" r="24"/><circle cx="216" cy="35" r="24"/></g>
      <g fill="#080b0d"><circle class="live-gaze" cx="116" cy="35" r="10"/><circle class="live-gaze" cx="216" cy="35" r="10"/></g></g>
      <path class="sky-smiling-eyes" d="M98 39q18-18 36 0m64 0q18-18 36 0" fill="none" stroke="#080b0d" stroke-width="4" stroke-linecap="round"/>
      <path class="live-mouth" d="M156 46q10 7 20 0" fill="none" stroke="#080b0d" stroke-width="5" stroke-linecap="round"/>`
    },
    ember: {
      name: 'Ember', subtitle: 'A quiet, mischievous grin', color: '#f5322c', ink: '#24100f',
      mouth: { x: 144, y: 43, width: 44, height: 28 },
      speakingMouth: '<path class="speaking-mouth" d="M154 56Q167 54 178 49Q170 70 154 56Z" fill="#221211"/>',
      drawing: `<defs>
        <clipPath id="ember-left"><path class="ember-eye-left" d="M91 42C91 28 101 19 117 19C133 19 145 28 145 42C145 56 133 65 117 65C101 65 91 56 91 42Z"/></clipPath>
        <clipPath id="ember-right"><path class="ember-eye-right" d="M187 42C187 28 197 19 213 19C229 19 241 28 241 42C241 56 229 65 213 65C197 65 187 56 187 42Z"/></clipPath>
      </defs>
      <g class="live-brows" fill="none" stroke="#221211" stroke-width="4" stroke-linecap="round">
        <path d="M110 13Q118 7 128 11M198 14Q206 7 216 8"/>
      </g>
      <g class="live-eyes" fill="#fff8f2" stroke="#bb211d" stroke-width="2">
        <path class="ember-eye-left" d="M91 42C91 28 101 19 117 19C133 19 145 28 145 42C145 56 133 65 117 65C101 65 91 56 91 42Z"/>
        <path class="ember-eye-right" d="M187 42C187 28 197 19 213 19C229 19 241 28 241 42C241 56 229 65 213 65C197 65 187 56 187 42Z"/>
        <g fill="#211a1a" stroke="none">
          <g clip-path="url(#ember-left)"><circle class="live-gaze" cx="117" cy="42" r="12"/></g>
          <g clip-path="url(#ember-right)"><circle class="live-gaze" cx="213" cy="42" r="12"/></g>
        </g>
      </g>
      <path class="live-mouth" d="M154 60Q169 61 177 53" fill="none" stroke="#221211" stroke-width="4" stroke-linecap="round"/>`
    },
    blush: {
      name: 'Blush', subtitle: 'Big eyes and rosy cheeks', color: '#b8d6e3', ink: '#172630',
      mouth: { x: 147, y: 43, width: 38, height: 26 },
      speakingMouth: '<path class="speaking-mouth" d="M155 53Q166 49 177 53Q170 73 161 65Q156 61 155 53Z" fill="#161719"/>',
      drawing: `<defs>
        <clipPath id="blush-left"><ellipse cx="118" cy="35" rx="23" ry="22"/></clipPath>
        <clipPath id="blush-right"><ellipse cx="214" cy="35" rx="23" ry="22"/></clipPath>
      </defs>
      <g class="live-eyes" stroke="#161719" stroke-width="2.6" stroke-linecap="round">
        <path d="M108 15l-3-7m13 5V5m10 10 2-8m74 8-3-7m13 5V5m10 10 2-8" fill="none"/>
        <g fill="#fffdfa"><ellipse cx="118" cy="35" rx="23" ry="22"/><ellipse cx="214" cy="35" rx="23" ry="22"/></g>
        <g fill="#161719" stroke="none">
          <g clip-path="url(#blush-left)"><ellipse class="live-gaze" cx="110" cy="35" rx="12" ry="17"/></g>
          <g clip-path="url(#blush-right)"><ellipse class="live-gaze" cx="206" cy="35" rx="12" ry="17"/></g>
        </g>
      </g>
      <g fill="#ff612f" stroke="#161719" stroke-width="2.4">
        <ellipse cx="87" cy="65" rx="19" ry="7"/><ellipse cx="245" cy="65" rx="19" ry="7"/>
        <path d="m76 70 7-11m2 12 7-12m2 11 6-9m134 9 7-11m2 12 7-12m2 11 6-9" fill="none"/>
      </g>
      <path class="live-mouth" d="M158 55C157 68 174 69 174 55" fill="none" stroke="#161719" stroke-width="2.6" stroke-linecap="round"/>`
    },
    ribbon: {
      name: 'Ribbon', subtitle: 'Big eyes and a pink bow', color: '#edb0b8', ink: '#321d28',
      mouth: { x: 149, y: 46, width: 34, height: 25 },
      speakingMouth: '<path class="speaking-mouth" d="M157 57Q166 54 175 57Q166 74 157 57Z" fill="#142028"/>',
      drawing: `<defs>
        <linearGradient id="ribbon-bow" x2="0" y2="1"><stop stop-color="#e67c9a"/><stop offset="1" stop-color="#ba4d73"/></linearGradient>
        <clipPath id="ribbon-left"><ellipse cx="121" cy="48" rx="23" ry="22"/></clipPath>
        <clipPath id="ribbon-right"><ellipse cx="211" cy="48" rx="23" ry="22"/></clipPath>
      </defs>
      <g transform="translate(58.1 5) scale(.65)" fill="url(#ribbon-bow)" stroke="#b45273" stroke-width="1">
        <path d="M166 14C149 1 124-4 119 3C113 12 115 25 123 27C137 30 155 22 166 16C177 22 195 30 209 27C217 25 219 12 213 3C208-4 183 1 166 14Z"/>
        <path d="M160 13Q145 9 132 9M160 16Q144 16 134 20M172 13Q187 9 200 9M172 16Q188 16 198 20" fill="none" opacity=".55"/>
        <rect x="159" y="10" width="14" height="12" rx="5"/>
      </g>
      <path class="live-brows" d="M113 24q6-5 12-3m82 0q6-2 12 3" fill="none" stroke="#142028" stroke-width="2.6" stroke-linecap="round"/>
      <g fill="#f48c92" opacity=".55"><ellipse cx="106" cy="71" rx="15" ry="5"/><ellipse cx="226" cy="71" rx="15" ry="5"/></g>
      <g class="live-eyes" fill="#fffdfa" stroke="#142028" stroke-width="1.8">
        <ellipse cx="121" cy="48" rx="23" ry="22"/><ellipse cx="211" cy="48" rx="23" ry="22"/>
        <g clip-path="url(#ribbon-left)"><g class="live-gaze" stroke="none"><circle cx="121" cy="47" r="14" fill="#081a23"/><circle cx="127" cy="40" r="3" fill="#fff"/></g></g>
        <g clip-path="url(#ribbon-right)"><g class="live-gaze" stroke="none"><circle cx="211" cy="47" r="14" fill="#081a23"/><circle cx="217" cy="40" r="3" fill="#fff"/></g></g>
      </g>
      <path class="live-mouth" d="M162 59q4 6 8 0" fill="none" stroke="#142028" stroke-width="2.5" stroke-linecap="round"/>`
    }
  });
});
