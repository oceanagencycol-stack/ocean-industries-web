/**
 * Qué frases están grabadas (`public/v19/voz/<idioma>/<huella>.mp3`). La huella sale del texto que se dice: si una frase cambia en
 * `textos.ts`, su grabación deja de servir y hay que hacerla otra vez. Este archivo lo escribe `tools/v19/voz/monta.py`.
 */
import type { Idioma } from './numeros.ts'

export const GRABADAS: Record<Idioma, string> = {
  es: '00b624x 01v4x0s 01v8hos 023a6wk 02t07oy 0358i8e 03kxn2c 06dvty2 06mmhbi 06wstqg 07k97dp 08c67je 096vjgt 0989drg 09ssd0u 0a4rm44 0axl5o0 0bzx890 0c5pljv 0c8y71y 0caq5kh 0cdspi3 0ddi2lz 0df8bm0 0dos8cx 0dy7y4z 0esk457 0fzshww 0hiucx8 0hk6lq0 0ig5rp0 0k1xjqo 0kcv4dd 0kn9n5r 0l989ci 0m0u0e8 0mclx1a 0mkd8i3 0mu76ru 0mzlxwt 0nm1bvp 0o5lwmd 0pn1o0r 0q0bwom 0r2a6ri 0rwnycf 0ryhq47 0svpz75 0vve86t 0w1a1b0 0w9xhuf 0wko83n 0wp39bo 0xnqm7w 0y34vnz 0y7u3bv 0ydctat 0yef86h 0znkumz 10d5fsi 10jqtz9 13v86s3 146xe74 15ml2vj 16wz8k8 176l1jk 18fo9n2 1a4jdfk 1b0avtl 1b6z8us 1bcydk8 1bv4wdb 1c0x810 1dmz51g 1ebfo1z 1er6py1 1fb5sgz 1fyaede 1gfjdyo 1hwobwj 1j193qx 1k6fyep 1k9ceah 1kzmrga 1l5lwno 1lxxxo2 1m48c3v 1mbyicz 1mnlmcv 1n01bw1 1nkuagv 1pekn7r 1pk0ccr 1prn8c9 1q3yn93 1q8ut56 1q9graf 1qsmach 1r0jbm2 1r4m1hn 1r4x1b4 1rp21rp 1rvsaz8 1s733t5 1sjyutg 1tg6on0 1vcb9g7 1wiux6l 1wtrfnc 1xdmq0p 1xno3fa 1y5utwr 1yh43y6 1yk0gjx 1yqfz04 1yxirl6',
  en: '',
  zh: '',
}
