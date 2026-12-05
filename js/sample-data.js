/* Built-in sample board. Same shape as the Import/Export JSON. */
(function () {
  function cat(name, items) {
    return {
      name: name,
      clues: items.map(function (x, i) {
        var q = { value: x[0], clue: x[1], answer: x[2] };
        if (x[3]) { q.audio = x[3]; q.start = x[4] || 0; }
        return q;
      })
    };
  }
  window.SAMPLE_GAME = {
    title: 'Bootleg Jeopardy',
    rounds: [
      {
        name: 'Round 1',
        dailyDoubles: 1,
        categories: [
          cat('Science', [
            [100, 'This planet is known as the Red Planet.', 'Mars'],
            [200, 'H2O is the chemical formula for this substance.', 'Water'],
            [300, 'This force keeps the planets in orbit around the Sun.', 'Gravity'],
            [400, 'This organelle is called the "powerhouse of the cell."', 'Mitochondria'],
            [500, 'This element has atomic number 79 and the symbol Au.', 'Gold']
          ]),
          cat('Geography', [
            [100, 'This is the largest ocean on Earth.', 'The Pacific Ocean'],
            [200, 'This city, not Sydney, is the capital of Australia.', 'Canberra'],
            [300, 'This river flows through Cairo, Egypt.', 'The Nile'],
            [400, 'This island nation lies off the southeast coast of India and was once called Ceylon.', 'Sri Lanka'],
            [500, 'This mountain range forms part of the boundary between Europe and Asia.', 'The Urals']
          ]),
          cat('Movies', [
            [100, 'In this Pixar film, a clownfish named Marlin searches for his son.', 'Finding Nemo'],
            [200, 'In The Wizard of Oz, this is the name of Dorothy\'s dog.', 'Toto'],
            [300, 'He directed both Jaws and E.T. the Extra-Terrestrial.', 'Steven Spielberg'],
            [400, 'In this 1997 film, Jack and Rose meet aboard an ill-fated ship.', 'Titanic'],
            [500, 'Alfred Hitchcock\'s 1960 thriller is set at the Bates Motel.', 'Psycho']
          ]),
          cat('Food & Drink', [
            [100, 'According to the saying, eating one of these a day keeps the doctor away.', 'An apple'],
            [200, 'This Japanese dish pairs vinegared rice with fish or other toppings.', 'Sushi'],
            [300, 'This soft Italian cheese is the classic topping of a Caprese salad.', 'Mozzarella'],
            [400, 'This spice, from crocus flowers, is the most expensive by weight.', 'Saffron'],
            [500, 'This French technique cooks food sealed in a bag in a water bath.', 'Sous vide']
          ]),
          cat('Guess the Song', [
            [100, 'Name this song and its artist.', '"Shape of You" by Ed Sheeran', 'https://www.youtube.com/watch?v=JGwWNGJdvx8', 53],
            [200, 'Name this song and its artist.', '"Uptown Funk" by Mark Ronson ft. Bruno Mars', 'https://www.youtube.com/watch?v=OPf0YbXqDm0', 30],
            [300, 'Name this song and its artist.', '"Rolling in the Deep" by Adele', 'https://www.youtube.com/watch?v=rYEDA3JcQqw', 45],
            [400, 'Name this song and its artist.', '"Don\'t Stop Believin\'" by Journey', 'https://www.youtube.com/watch?v=x3idGV-7kSQ', 50],
            [500, 'Name this song and its artist.', '"Billie Jean" by Michael Jackson', 'https://www.youtube.com/watch?v=Zi_XLOBDo_Y', 30]
          ])
        ]
      },
      {
        name: 'Round 2',
        dailyDoubles: 2,
        categories: [
          cat('History', [
            [200, 'This ancient wonder near Cairo is the only one still standing.', 'The Great Pyramid of Giza'],
            [400, 'The Berlin Wall fell in this year.', '1989'],
            [600, 'This English queen was on the throne when the Spanish Armada was defeated in 1588.', 'Elizabeth I'],
            [800, 'The Pilgrims crossed the Atlantic in 1620 aboard this ship.', 'The Mayflower'],
            [1000, 'This Carthaginian general famously crossed the Alps with war elephants.', 'Hannibal']
          ]),
          cat('Music', [
            [200, 'This instrument has 88 keys.', 'The piano'],
            [400, 'In sheet music, this Italian term means "loud."', 'Forte'],
            [600, 'This composer wrote his Ninth Symphony, with its "Ode to Joy," while almost totally deaf.', 'Beethoven'],
            [800, 'Freddie Mercury fronted this band, which recorded "Bohemian Rhapsody."', 'Queen'],
            [1000, 'Vivaldi\'s best-known violin concertos are named for these four things.', 'The Four Seasons']
          ]),
          cat('Sports', [
            [200, 'A soccer team has this many players on the field.', 'Eleven'],
            [400, 'This sport is played on grass at Wimbledon.', 'Tennis'],
            [600, 'This country hosts the Tour de France.', 'France'],
            [800, 'In golf, one stroke under par on a hole is called this.', 'A birdie'],
            [1000, 'The first modern Olympic Games, in 1896, were held in this Greek capital.', 'Athens']
          ]),
          cat('Animals', [
            [200, 'This is the fastest land animal.', 'The cheetah'],
            [400, 'A group of lions is called this.', 'A pride'],
            [600, 'This is the only mammal capable of true, sustained flight.', 'The bat'],
            [800, 'A baby of this Australian animal is called a joey.', 'The kangaroo'],
            [1000, 'An octopus has this many hearts.', 'Three']
          ]),
          cat('Technology', [
            [200, 'The "WWW" in a web address stands for these three words.', 'World Wide Web'],
            [400, 'Steve Jobs and Steve Wozniak co-founded this company in 1976.', 'Apple'],
            [600, 'Computers represent data in binary, using these two digits.', '0 and 1'],
            [800, 'The Python programming language is named after this British comedy group.', 'Monty Python'],
            [1000, 'This British scientist invented the World Wide Web in 1989.', 'Tim Berners-Lee']
          ])
        ]
      }
    ],
    final: {
      category: 'Final Question',
      clue: 'This is the only continent that lies in all four hemispheres: northern, southern, eastern and western.',
      answer: 'Africa'
    }
  };
})();
