# Gĩkũyũ Translator: design

**Audience.** People who use this every day: Gĩkũyũ speakers and learners, families, and anyone who needs a phrase quickly, mostly on a phone.

**Concept.** The tool is the home page. No landing page, no sign-up wall: type, read, listen. The identity comes from the language itself: the diacritic letters ĩ and ũ are picked out in bougainvillea-pink in the wordmark, and the favicon is a "ĩ" (a stem with its tilde).

**Palette.** Petrol #0B4A52 (output panel, headings) · Lagoon #168088 (focus, active states) · Mist #E6F0EF (page) · Chalk #F8FBFA (input panel) · Bougainvillea #C8286B (Listen button, the diacritics, focus ring; #FF6FA5 on dark) · Ink #112326 (text). White on Petrol is 9:1, white on Bougainvillea 5.6:1. Chosen so it shares no hue with the other sites (Sucre is forest green and orange).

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

**Signature element.** The red-earth diacritics in the wordmark and favicon, and the dark petrol output panel that makes the Gĩkũyũ text the loudest thing on the page.

**Behaviour.** Translates after a 600 ms pause. Swap turns it into Gĩkũyũ to English (needs OPENAI_API_KEY). Listen plays the recorded voice for library phrases, otherwise calls /api/speak. Recent phrases stay in the browser.
