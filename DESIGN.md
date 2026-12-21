# Gĩkũyũ Translator: design

**Audience.** People who use this every day: Gĩkũyũ speakers and learners, families, and anyone who needs a phrase quickly, mostly on a phone.

**Concept.** The tool is the home page. No landing page, no sign-up wall: type, read, listen. The identity comes from the language itself: the diacritic letters ĩ and ũ are picked out in red-earth colour in the wordmark, and the favicon is a "ĩ" (a stem with its tilde).

**Palette.** Highland #0E3B2C (forest, output panel, headings) · Tea #2F7D4F (focus, active states) · Mist #EDF2EA (page) · Chalk #FAFBF7 (input panel) · Murram #C2451E (red earth: Listen button, the diacritics, focus ring) · Ink #14201A (text). White on Highland is 12:1, white on Murram 4.9:1.

**Type.** Hanken Grotesk (interface and input) and Literata (Gĩkũyũ output and headings). Both cover ĩ and ũ. Scale: 32/60 headline, 28 input and output on desktop, 24 on mobile, 14 for controls.

**Wireframe (desktop).**
```
Gĩkũyũ Translator                    Saved  Speak  History  About  ◐
Say it in Gĩkũyũ.
English or Kiswahili in, Gĩkũyũ out, as you type.
┌────────────────────────┐        ┌────────────────────────┐
│ [English] Kiswahili    │        │ Gĩkũyũ                 │
│ Type or paste here     │  ⇄     │ Nĩ ngatho              │
│                        │        │                        │
│ 🎤 ✕            9/5000 │        │ [Listen]  copy save    │
└────────────────────────┘        └────────────────────────┘
Try one: (chips)                  Recent: (rows)
```

**Signature element.** The red-earth diacritics in the wordmark and favicon, and the dark forest output panel that makes the Gĩkũyũ text the loudest thing on the page.

**Behaviour.** Translates after a 600 ms pause. Swap turns it into Gĩkũyũ to English (needs OPENAI_API_KEY). Listen plays the recorded voice for library phrases, otherwise calls /api/speak. Recent phrases stay in the browser.
