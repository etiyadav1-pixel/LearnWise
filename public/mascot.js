/*
 * The chameleon, hand-drawn as SVG.
 * LW.mascot(mood, gold)   mood: 'cool' (default), 'happy', 'oops', 'think' or 'trophy'. gold = true paints him gold.
 * LW.mascotHead()   just the face, for the logo
 * LW.heroScene()    the chameleon on a stack of books, for the home page
 */
(function (root) {
  'use strict';

  var INK = '#0E1B3D', GREEN = '#7BD14A', DARK = '#4E9E36', BELLY = '#C9EE97', LEMON = '#E6F25A', SPARK = '#FFC81F';
  var LINE = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';

  // A dark tube under a green tube looks like an outlined arm or tail.
  function tube(d, width) {
    return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + width + '"/>' +
      '<path d="' + d + '" fill="none" stroke="' + GREEN + '" stroke-width="' + (width - 8) + '"/>';
  }

  function dot(x, y, r, color) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '" stroke="none"/>';
  }

  function eye(x, y, r) {
    return dot(x, y, r, INK) + dot(x + r * 0.4, y - r * 0.4, r * 0.32, '#FFFFFF');
  }

  var glasses =
    '<path d="M81 94 L95 96 M159 96 L173 94" fill="none"/>' +
    '<circle cx="110" cy="96" r="15" fill="#FFFFFF" fill-opacity=".75"/>' +
    '<circle cx="144" cy="96" r="15" fill="#FFFFFF" fill-opacity=".75"/>' +
    '<path d="M125 95 Q127 91 129 95" fill="none"/>';

  var lids =
    '<path d="M96 97 A14 14 0 0 1 124 97 Z" fill="' + GREEN + '" stroke-width="3.5"/>' +
    '<path d="M130 95 A14 14 0 0 1 158 95 Z" fill="' + GREEN + '" stroke-width="3.5"/>';

  var FACES = {
    cool: eye(115, 99, 5.5) + eye(149, 97, 5.5) + lids +
      '<path d="M128 122 Q148 127 166 114" fill="none" stroke-width="3.5"/>',
    happy: '<path d="M101 99 Q110 87 119 99 M135 99 Q144 87 153 99" fill="none" stroke-width="4.5"/>' +
      '<path d="M116 117 Q134 121 152 115 Q148 134 133 133 Q120 132 116 117 Z" fill="' + INK + '" stroke-width="3"/>' +
      '<path d="M125 129 Q134 122 143 128 Q134 134 125 129 Z" fill="#FF7A8A" stroke="none"/>' +
      '<ellipse cx="95" cy="116" rx="7" ry="4" fill="#FF9C8A" stroke="none" opacity=".7"/>' +
      '<ellipse cx="161" cy="114" rx="6" ry="4" fill="#FF9C8A" stroke="none" opacity=".7"/>',
    oops: eye(110, 97, 7.5) + eye(144, 97, 7.5) +
      '<path d="M96 76 L108 72 M146 72 L158 76" fill="none" stroke-width="3.5"/>' +
      '<path d="M120 125 Q127 117 134 124 Q140 129 147 121" fill="none" stroke-width="3.5"/>' +
      '<path d="M182 78 Q194 94 182 98 Q170 94 182 78 Z" fill="#BDE9F5" stroke-width="3"/>',
    think: eye(115, 90, 6) + eye(149, 90, 6) +
      '<path d="M98 74 L114 74 M138 70 L156 74" fill="none" stroke-width="3.5"/>' +
      '<path d="M132 121 L150 118" fill="none" stroke-width="3.5"/>'
  };

  var sparks =
    '<g fill="none" stroke="' + SPARK + '" stroke-width="5" stroke-linecap="round">' +
    '<path d="M180 42 L187 27"/><path d="M191 51 L206 42"/><path d="M193 65 L209 63"/></g>';

  var laptop =
    '<path d="M134 146 L200 138 L204 194 L138 199 Z" fill="#243B6B"/>' +
    '<path d="M160 184 L169 157 L178 184 M163.5 175 L174.5 175" fill="none" stroke="' + SPARK + '" stroke-width="4.5"/>' +
    '<path d="M124 199 L212 193 L216 203 L126 210 Z" fill="#16294F"/>' +
    '<ellipse cx="131" cy="199" rx="11" ry="7" fill="' + GREEN + '"/>';

  function head(mood) {
    return (
      // swept-back crest, then the head over it
      '<path d="M84 118 L66 110 L76 101 L60 88 L74 81 L62 58 C82 44 116 46 142 70 Z" fill="#5DB23F"/>' +
      '<path d="M80 108 C78 80 100 62 128 64 C152 66 170 82 172 102 C174 122 156 136 128 136 C100 136 82 126 80 108 Z" fill="' + GREEN + '"/>' +
      dot(100, 76, 4, DARK) + dot(152, 78, 3.5, DARK) + dot(90, 122, 3.5, DARK) +
      dot(119, 73, 3.5, LEMON) + dot(162, 117, 3, LEMON) + dot(132, 71, 2.5, LEMON) +
      glasses + FACES[mood]
    );
  }

  var trophy =
    '<path d="M180 90 C166 88 168 108 186 110 M212 90 C226 88 224 108 206 110" fill="none"/>' +
    '<path d="M179 82 H213 C213 108 207 118 196 120 C185 118 179 108 179 82 Z" fill="' + SPARK + '"/>' +
    '<path d="M187 90 C187 100 189 106 192 110" fill="none" stroke="#FFF3B8"/>' +
    '<path d="M196 120 V132" fill="none"/><path d="M183 141 V133 H209 V141 Z" fill="#243B6B"/>' +
    '<ellipse cx="196" cy="147" rx="12" ry="8" fill="' + GREEN + '"/>';
  FACES.trophy = FACES.happy;

  function figure(mood) {
    var props = {
      cool: laptop,
      happy: tube('M90 170 C70 164 62 146 60 130', 20) + tube('M156 168 C176 162 184 146 188 128', 20),
      oops: tube('M92 172 C88 158 92 146 98 138', 19) + tube('M154 172 C160 158 158 146 152 138', 19),
      think: tube('M156 182 C168 166 158 148 146 139', 19),
      trophy: tube('M90 170 C70 164 62 146 60 130', 20) + tube('M154 172 C172 172 186 164 194 152', 20) + trophy
    };
    var extra = { cool: sparks, happy: sparks, oops: '', trophy: sparks };
    extra.think = '<path d="M184 52 C182 34 208 34 206 50 C205 60 195 60 195 70 M195 81 L195 82" fill="none" stroke="' + SPARK +
      '" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>';
    return (
      '<g ' + LINE + '>' +
      tube('M100 196 C66 206 36 192 38 166 C40 144 68 140 76 156 C82 170 66 180 58 170', 22) +
      '<path d="M84 206 C78 170 94 144 124 144 C152 144 166 170 160 206 Z" fill="' + GREEN + '"/>' +
      '<path d="M106 205 C104 182 112 166 124 166 C136 166 144 182 142 205 Z" fill="' + BELLY + '" stroke="none"/>' +
      dot(96, 184, 5, DARK) + dot(151, 178, 4, DARK) + dot(98, 170, 3, LEMON) +
      '<g transform="translate(0 12)">' + head(mood) + '</g>' + props[mood] + '</g>' + extra[mood]
    );
  }

  // Every body colour and its gold version.
  var GOLD = [[GREEN, '#FFC933'], [DARK, '#D98E0B'], ['#5DB23F', '#F0A41C'], [BELLY, '#FFF0B0'], [LEMON, '#FFF7D1']];

  root.LW.mascot = function (mood, gold) {
    var body = figure(mood || 'cool');
    if (gold) GOLD.forEach(function (c) { body = body.split(c[0]).join(c[1]); });
    return '<svg class="mascot mascot-' + (mood || 'cool') + '" viewBox="22 20 204 204" aria-hidden="true" focusable="false">' +
      '<ellipse cx="124" cy="213" rx="84" ry="8" fill="' + INK + '" opacity=".1"/>' + body + '</svg>';
  };

  root.LW.mascotHead = function () {
    return '<svg viewBox="56 40 122 100" aria-hidden="true" focusable="false"><g ' + LINE + '>' + head('cool') + '</g></svg>';
  };

  root.LW.heroScene = function () {
    return '<svg viewBox="0 0 320 300" role="img" aria-label="A green chameleon in round glasses, working on a laptop on top of two books">' +
      '<path d="M64 74 C96 22 196 12 254 42 C304 68 312 142 292 192 C272 242 200 252 140 242 C80 232 30 202 30 152 C30 112 42 94 64 74 Z" fill="#FDEDB8"/>' +
      '<ellipse cx="164" cy="284" rx="128" ry="11" fill="#CFC9F0"/>' +
      '<g stroke="' + INK + '" stroke-width="4" stroke-linejoin="round">' +
      '<rect x="54" y="244" width="220" height="32" rx="9" fill="#FFD84A"/>' +
      '<rect x="62" y="251" width="204" height="14" rx="3" fill="#FFFDF5" stroke-width="2.5"/>' +
      '<rect x="72" y="212" width="196" height="32" rx="9" fill="#243B6B"/>' +
      '<rect x="80" y="219" width="180" height="14" rx="3" fill="#FFFDF5" stroke-width="2.5"/></g>' +
      '<g transform="translate(40 2)">' + figure('cool') + '</g></svg>';
  };
})(this);
