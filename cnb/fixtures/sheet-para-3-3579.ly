\version "2.24.2"

%% Para-3-3579: a chromatic scale, then minor and major thirds.
%% Written by engrave-reference-sheets.mjs; change the template there.
%% The include is the checked-in export of para-3-3579-config.json; write
%% 'side in its cnb:stem-place line to move every stem to the side.
#(set-global-staff-size 10)
\include "para-3-3579-export-baseline.ly"

\paper {
  indent = 0
  left-margin = 15\mm
  right-margin = 15\mm
  top-margin = 10\mm
  bottom-margin = 10\mm
  ragged-right = ##f
  ragged-last = ##f
  ragged-last-bottom = ##f
  tagline = ##f
  markup-markup-spacing = #'((basic-distance . 10) (padding . 2))
  markup-system-spacing =
    #'((basic-distance . 0) (minimum-distance . 0) (padding . 1) (stretchability . 0))
  score-markup-spacing =
    #'((basic-distance . 0) (minimum-distance . 0) (padding . 2) (stretchability . 60))
}

\markup \fill-line { \abs-fontsize #18 \bold "Para-3-3579" }

\score {
  \header { piece = \markup \abs-fontsize #9 "Chromatic scale, up two octaves" }
  {
    \key c \major
    \time 3/4
    \cadenzaOn
    c'4 cis' d' dis' e' f' fis' g' gis' a' ais' b' c'' cis'' d'' dis'' e'' f'' fis'' g'' gis'' a'' ais'' b'' c'''
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Chromatic scale, down two octaves" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    c'''4 b'' ais'' a'' gis'' g'' fis'' f'' e'' dis'' d'' cis'' c'' b' ais' a' gis' g' fis' f' e' dis' d' cis' c'
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Chromatic scale in minims" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    c'2 cis' d' dis' e' f' fis' g' gis' a' ais' b' c''
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Chromatic scale in semibreves" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    c'1 cis' d' dis' e' f' fis' g' gis' a' ais' b' c''
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Minor thirds in crotchets" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    <c' dis'>4 <cis' e'> <d' f'> <dis' fis'> <e' g'> <f' gis'> <fis' a'> <g' ais'> <gis' b'> <a' c''> <ais' cis''> <b' d''> <c'' dis''>
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Minor thirds in minims" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    <c' dis'>2 <cis' e'> <d' f'> <dis' fis'> <e' g'> <f' gis'> <fis' a'> <g' ais'> <gis' b'> <a' c''> <ais' cis''> <b' d''> <c'' dis''>
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Major thirds in crotchets" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    <c' e'>4 <cis' f'> <d' fis'> <dis' g'> <e' gis'> <f' a'> <fis' ais'> <g' b'> <gis' c''> <a' cis''> <ais' d''> <b' dis''> <c'' e''>
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Major thirds in minims" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    <c' e'>2 <cis' f'> <d' fis'> <dis' g'> <e' gis'> <f' a'> <fis' ais'> <g' b'> <gis' c''> <a' cis''> <ais' d''> <b' dis''> <c'' e''>
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Minor thirds as melodic steps" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    c'8[ dis'] cis'8[ e'] d'8[ f'] dis'8[ fis'] e'8[ g'] f'8[ gis'] fis'8[ a'] g'8[ ais'] gis'8[ b'] a'8[ c''] ais'8[ cis''] b'8[ d'']
    \bar "|."
  }
}

\score {
  \header { piece = \markup \abs-fontsize #9 "Major thirds as melodic steps" }
  {
    \key c \major
    \time 3/4
    \omit Staff.TimeSignature
    \cadenzaOn
    c'8[ e'] cis'8[ f'] d'8[ fis'] dis'8[ g'] e'8[ gis'] f'8[ a'] fis'8[ ais'] g'8[ b'] gis'8[ c''] a'8[ cis''] ais'8[ d''] b'8[ dis'']
    \bar "|."
  }
}
