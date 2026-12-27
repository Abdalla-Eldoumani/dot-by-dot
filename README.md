# Dot by Dot Arabic, audio page

The page behind the QR codes in the four Dot by Dot Arabic workbooks. You tap a word, hear it, and watch a pen write it, line first and dots last. Then you can trace it with a finger, find it by ear, or write what you hear.

It is online at https://abdalla-eldoumani.github.io/dot-by-dot/, free and without accounts.

To run it on your own machine, serve the folder and open http://localhost:8000:

```
python3 -m http.server 8000
```

If you open `index.html` straight from the folder, the words and the sound work, but the pen and the pictures stay away, because browsers do not let a page on disk load them.

## What is where

- `index.html` has the lessons of *Read and Write the Alphabet*, `kids/` those of *My First Arabic Letters*, `reading/` those of *First Reading* and `puzzles/` those of *Word Puzzles*.
- `app.js` and `app.css` are the whole program. There is no build step and nothing to install.
- `clips/` has one file for every word, named after the word in Latin letters. Two words that look the same that way get a number, so `matar.mp3` is an airport and `matar-2.mp3` is rain.
- `pen.json` has the lines a pen makes for every letter shape, and for every word the shapes it is made of.
- `sheets.pdf` has a practice sheet for every letter. Print as many as you need.
- `corrections/` lists mistakes found in the printed books, with the page and what it should say.

The codes are printed on paper, so the name of this repository and the addresses of these pages cannot change.

## What it does not do

- It does not judge your handwriting. In dictation the pen shows the word next to yours and you compare the two.
- It keeps what you have finished in your browser and nowhere else. If you clear the browser's data, that is gone.
- Two words, ضَلَّ and عَضَّ, have no sound yet.

## Who reads the words

People recorded many of them for Shtooka and Lingua Libre, two projects that collect the sound of words for anyone to use. The `credits/` page names the voice, the source and the license of every clip. The clips were cut to the word and brought to the same loudness, and they keep the license of the original.

Where nobody has recorded a word, a computer voice reads it, Supertonic 3 by Supertone. The lists mark those words with a small dotted ring.

The pictures come from the Noto Emoji font, and the type is Alegreya, Alegreya Sans, Andika and Scheherazade New. All of them are under the Open Font License.
