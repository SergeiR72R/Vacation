/* Точки для карты и кнопок Google Maps.
   kind: sight (достопримечательность), parking, food (еда и магазины), home (ночёвка).
   q — как точку найдёт Google Maps; без q используются координаты. */
const PLACES = {
  mannheim: { name: 'Мангейм', kind: 'home', lat: 49.4893, lon: 8.4673, q: 'Mannheim, Germany', note: 'Старт и финиш', day: 1 },
  sigismond: { name: 'Дом в Сен-Сижимоне', kind: 'home', lat: 46.083, lon: 6.6014, q: '1868 Route des Hauts Choseaux, 74300 Saint-Sigismond, France', note: 'Ночь 30–31 декабря', day: 1 },
  convento: { name: 'Дом в Конвенто', kind: 'home', lat: 45.4927, lon: 7.5336, q: 'Frazione Convento, 8, 10080 Ronco Canavese TO, Italy', note: 'База 31 декабря – 5 января', day: 2 },

  weil: { name: 'Заправка у Вайль-ам-Райн', kind: 'food', lat: 47.5933, lon: 7.6116, q: 'Tankstelle, Weil am Rhein, Germany', note: 'Последняя заправка в Германии', day: 1 },
  gruyeres: { name: 'Грюйер, Rue du Bourg', kind: 'sight', lat: 46.5837, lon: 7.0816, q: 'Rue du Bourg, 1663 Gruyères, Switzerland', note: 'Средневековый городок', day: 1 },
  'gruyeres-castle': { name: 'Замок Грюйер', kind: 'sight', lat: 46.5848, lon: 7.0841, q: 'Château de Gruyères, Switzerland', note: 'XIII век, вид на предальпы', day: 1 },
  'gruyeres-p3': { name: 'Parking P3, Грюйер', kind: 'parking', lat: 46.5835, lon: 7.0774, q: 'Parking P3, Route de la Cité, 1663 Gruyères, Switzerland', note: '1 CHF/ч, 7 минут пешком', day: 1 },
  vevey: { name: 'Вилка в озере и памятник Чаплину, Веве', kind: 'sight', lat: 46.4578, lon: 6.8462, q: 'La Fourchette, Quai Perdonnet, 1800 Vevey, Switzerland', note: 'Набережная Женевского озера', day: 1 },
  'vevey-p': { name: 'Парковка Place du Marché, Веве', kind: 'parking', lat: 46.4596, lon: 6.8422, q: 'Place du Marché, 1800 Vevey, Switzerland', note: '≈ 2 CHF/ч, 6 минут до вилки', day: 1 },
  'lidl-cluses': { name: 'Lidl, Клюз', kind: 'food', lat: 46.0678, lon: 6.5835, q: 'Lidl, 350 Avenue de Châtillon, 74300 Cluses, France', note: 'Пн–сб до 19:30', day: 1 },

  chamonix: { name: 'Шамони, Place Balmat', kind: 'sight', lat: 45.9231, lon: 6.8695, q: 'Place Balmat, 74400 Chamonix-Mont-Blanc, France', note: 'Запасной план при облаках', day: 2 },
  'chamonix-p': { name: 'Parking Saint-Michel, Шамони', kind: 'parking', lat: 45.9242, lon: 6.8669, q: 'Parking Saint-Michel, 611 Allée Recteur Payot, 74400 Chamonix-Mont-Blanc', note: 'Первый час бесплатно, высота до 2 м', day: 2 },
  tmb: { name: 'Тоннель Монблан, французский портал', kind: 'sight', lat: 45.9015, lon: 6.861, q: 'Tunnel du Mont-Blanc, plateforme française, Chamonix', note: '11,6 км, 55,50 € в одну сторону', day: 2 },
  skyway: { name: 'Skyway Monte Bianco', kind: 'sight', lat: 45.8375, lon: 6.9409, q: 'Skyway Monte Bianco, Courmayeur, Italy', note: 'Канатная дорога на 3466 м', day: 2 },
  'skyway-p': { name: 'Парковка Skyway', kind: 'parking', lat: 45.8369, lon: 6.9418, q: 'Parcheggio Skyway Monte Bianco, Entrèves, Courmayeur', note: '30 минут бесплатно, далее 2 €/ч', day: 2 },
  helbronner: { name: 'Пунта Хельброннер', kind: 'sight', lat: 45.8459, lon: 6.9318, q: 'Punta Helbronner', note: '3466 м, верхняя станция', day: 2 },
  courmayeur: { name: 'Курмайёр, Via Roma', kind: 'sight', lat: 45.7898, lon: 6.9734, q: 'Via Roma, 11013 Courmayeur AO, Italy', note: 'Пешеходная улица, по желанию', day: 2 },
  bennet: { name: 'Bennet, Кастелламонте', kind: 'food', lat: 45.382, lon: 7.7127, q: 'Bennet, Via Giuseppe Romana 40, 10081 Castellamonte TO, Italy', note: '31 декабря до 19:00, 1 января закрыт', day: 2 },

  campiglia: { name: 'Кампилья-Соана', kind: 'sight', lat: 45.5392, lon: 7.5339, q: 'Campiglia Soana, Valprato Soana TO, Italy', note: '1350 м, конец дороги', day: 3 },
  piamprato: { name: 'Пьямпрато, Pianeta Neve', kind: 'sight', lat: 45.5554, lon: 7.5741, q: 'Piamprato, Valprato Soana TO, Italy', note: '1550 м, санки и учебный склон', day: 3 },

  noasca: { name: 'Водопад Ноаска', kind: 'sight', lat: 45.456, lon: 7.3127, q: 'Cascata di Noasca, Noasca TO, Italy', note: 'Высота 32 м', day: 4 },
  ceresole: { name: 'Черезоле-Реале, набережная озера', kind: 'sight', lat: 45.4325, lon: 7.2324, q: 'Ceresole Reale TO, Italy', note: '1620 м', day: 4 },
  sciatore: { name: 'Lo Sciatore, бар-ресторан', kind: 'food', lat: 45.4516, lon: 7.186, q: 'Lo Sciatore, Borgata Chiapili Inferiore 1, Ceresole Reale TO', note: 'Позвонить заранее: 347 960 1880', day: 4 },
  belmonte: { name: 'Сакро-Монте-ди-Бельмонте', kind: 'sight', lat: 45.3687, lon: 7.6327, q: 'Santuario di Belmonte, 10087 Valperga TO, Italy', note: 'ЮНЕСКО, 13 часовен', day: 4 },
  'pont-crai': { name: 'Crai, Понт-Канавезе', kind: 'food', lat: 45.4202, lon: 7.5949, q: 'Crai, Piazza Craveri, 10085 Pont Canavese TO, Italy', note: 'Сб 08:00–13:00 и 15:30–20:00', day: 4 },

  bard: { name: 'Крепость Форте-ди-Бард', kind: 'sight', lat: 45.6081, lon: 7.745, q: 'Forte di Bard, 11020 Bard AO, Italy', note: 'Музей Альп, 10:00–19:30', day: 5 },
  'bard-p': { name: 'Парковки крепости Бард', kind: 'parking', lat: 45.6101, lon: 7.7448, q: 'Parcheggio Multipiano Forte di Bard, Bard AO', note: 'P0 5 €/день, P1 бесплатно', day: 5 },
  'ivrea-p': { name: 'Парковка Piazza Freguglia, Ивреа', kind: 'parking', lat: 45.4664, lon: 7.8811, q: 'Piazza Freguglia, 10015 Ivrea TO, Italy', note: 'В воскресенье бесплатно', day: 5 },
  ivrea: { name: 'Ивреа, Piazza Ottinetti', kind: 'sight', lat: 45.4675, lon: 7.8783, q: 'Piazza Ottinetti, 10015 Ivrea TO, Italy', note: 'Исторический центр', day: 5 },
  'ivrea-castle': { name: 'Замок Ивреи', kind: 'sight', lat: 45.4679, lon: 7.8737, q: 'Castello di Ivrea, Ivrea TO', note: '1358 год, «красные башни»', day: 5 },
  'ivrea-bridge': { name: 'Понте-Веккьо, Ивреа', kind: 'sight', lat: 45.4646, lon: 7.8711, q: 'Ponte Vecchio, Ivrea TO', note: 'Мост через Дора-Бальтеа', day: 5 },
  'sale-pepe': { name: 'Пиццерия Sale e Pepe', kind: 'food', lat: 45.4674, lon: 7.8716, q: 'Pizzeria Sale e Pepe, Piazza Gino Pistoni, Ivrea TO', note: 'Вс с 19:00, тел. 0125 425769', day: 5 },
  'da-adamo': { name: 'Пиццерия Da Adamo', kind: 'food', lat: 45.4627, lon: 7.8746, q: 'Da Adamo, Corso Costantino Nigra 53, 10015 Ivrea TO', note: 'С 17:00, в воскресенье уточнить', day: 5 },

  chardonney: { name: 'Гондола Chardonney, Шампорше', kind: 'sight', lat: 45.621, lon: 7.6059, q: 'Telecabina Chardonney-Laris, Champorcher AO, Italy', note: 'Вариант А: лыжи, 1448 м', day: 6 },
  laris: { name: 'Ларис, верхняя станция', kind: 'sight', lat: 45.6089, lon: 7.5849, q: 'Laris, Champorcher AO', note: '1930 м, учебные ленты', day: 6 },
  'aosta-pila-p': { name: 'Парковка у канатки Аоста–Пила', kind: 'parking', lat: 45.7326, lon: 7.3216, q: 'Telecabina Aosta-Pila, Strada Ponte Suaz 4, 11100 Aosta, Italy', note: 'Вариант Б: бесплатно', day: 6 },
  pila: { name: 'Пила', kind: 'sight', lat: 45.6873, lon: 7.3108, q: 'Pila, Gressan AO, Italy', note: '1800 м, панорама', day: 6 },
  'aosta-chanoux': { name: 'Аоста, Piazza Chanoux', kind: 'sight', lat: 45.738, lon: 7.3208, q: 'Piazza Chanoux, 11100 Aosta, Italy', note: 'Рождественский рынок до 6 января', day: 6 },
  'aosta-teatro': { name: 'Римский театр, Аоста', kind: 'sight', lat: 45.7387, lon: 7.322, q: 'Teatro Romano, Aosta, Italy', note: 'Фасад высотой 22 м', day: 6 },
  'aosta-arco': { name: 'Арка Августа, Аоста', kind: 'sight', lat: 45.7393, lon: 7.3281, q: "Arco d'Augusto, Aosta, Italy", note: '25 год до н. э.', day: 6 },
  'gros-cidac': { name: 'Gros Cidac, Аоста', kind: 'food', lat: 45.7319, lon: 7.3173, q: 'Gros Cidac, Via Paravera 4, 11100 Aosta, Italy', note: 'Ежедневно 07:30–20:30', day: 6 },
  'vittorio-park': { name: 'Паркинг Vittorio Park, Турин', kind: 'parking', lat: 45.0651, lon: 7.6949, q: 'Vittorio Park, Piazza Vittorio Veneto 14, 10123 Torino, Italy', note: 'Вариант В: 1,80 €/ч, до 18 €/день', day: 6 },
  cappuccini: { name: 'Монте-деи-Каппуччини, Турин', kind: 'sight', lat: 45.0596, lon: 7.6975, q: 'Monte dei Cappuccini, Torino, Italy', note: 'Смотровая: город и Альпы', day: 6 },
  mole: { name: 'Моле-Антонеллиана, Музей кино', kind: 'sight', lat: 45.069, lon: 7.6932, q: 'Museo Nazionale del Cinema, Mole Antonelliana, Torino', note: 'Пн 09:00–19:00', day: 6 },
  'piazza-castello': { name: 'Турин, Piazza Castello', kind: 'sight', lat: 45.0711, lon: 7.6857, q: 'Piazza Castello, Torino, Italy', note: 'Королевский дворец', day: 6 },
  pieros: { name: "Piero's Farinata, Турин", kind: 'food', lat: 45.0669, lon: 7.69, q: "Piero's, Via Principe Amedeo 25, 10123 Torino, Italy", note: 'Фарината и пицца на вынос', day: 6 },

  'bz-p': { name: 'Autosilo Piazza del Sole, Беллинцона', kind: 'parking', lat: 46.1933, lon: 9.024, q: 'Autosilo Piazza del Sole, 6500 Bellinzona, Switzerland', note: '2 CHF/ч, лифт к замку рядом', day: 7 },
  bellinzona: { name: 'Кастельгранде, Беллинцона', kind: 'sight', lat: 46.1929, lon: 9.0217, q: 'Castelgrande, 6500 Bellinzona, Switzerland', note: 'ЮНЕСКО, зимой 10:30–16:00', day: 7 },
  gotthard: { name: 'Сен-Готардский тоннель, южный портал', kind: 'sight', lat: 46.529, lon: 8.6086, q: 'Airolo, Switzerland', note: '16,9 км под Альпами', day: 7 },
  'lu-p': { name: 'Parkhaus Altstadt, Люцерн', kind: 'parking', lat: 47.052, lon: 8.2992, q: 'Parkhaus Altstadt, Baselstrasse 4, 6003 Luzern, Switzerland', note: '4 CHF за час, 6 CHF за два', day: 7 },
  'lu-p2': { name: 'City-Parking, Люцерн', kind: 'parking', lat: 47.0579, lon: 8.3097, q: 'City Parking, Zürichstrasse 35, 6004 Luzern, Switzerland', note: '3 CHF за час, 5 CHF за два', day: 7 },
  luzern: { name: 'Капелльбрюкке, Люцерн', kind: 'sight', lat: 47.0518, lon: 8.3077, q: 'Kapellbrücke, 6002 Luzern, Switzerland', note: 'Деревянный мост XIV века', day: 7 },
};
