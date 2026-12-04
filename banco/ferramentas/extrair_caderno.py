# Separa as questões dos cadernos: texto da banca, alternativas, gabarito, prova de origem e figuras
import fitz, re, json, hashlib, glob, os, unicodedata, collections
import sys
# uso: python3 extrair_caderno.py PASTA_DOS_PDFS PASTA_DE_SAIDA
ENTRADA = sys.argv[1] if len(sys.argv) > 1 else '.'
SAIDA = sys.argv[2] if len(sys.argv) > 2 else './saida'
os.makedirs(f'{SAIDA}/figuras', exist_ok=True)

RUIDO = [re.compile(p) for p in [r'^\d{2}/\d{2}/\d{4}, \d{2}:\d{2}', r'^Caderno Língua Portuguesa', r'^Língua Portuguesa para PM PE - 2026',
         r'^Ordenação:', r'^https?://www\.tecconcursos\.com\.br/(questoes/cadernos|s/)', r'^\d+/\d+$']]
MARCA = re.compile(r'^www\.tecconcursos\.com\.br/questoes/\d+$')

def slug(s, n):
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().upper()
    return re.sub(r'[^A-Z0-9]+', '-', s).strip('-')[:n].strip('-')

def h(s, n=6): return hashlib.sha1(s.encode()).hexdigest()[:n].upper()

ASSUNTO = {
  'Interpretação de Textos (Compreensão)': 'Interpretação de textos',
  'Pontuação (Ponto, Vírgula, Travessão, Aspas, Parênteses, etc)': 'Pontuação',
  'Coerência. Coesão (Anáfora, Catáfora, Uso dos Conectores - Pronomes Relativos, Conjunções, etc)': 'Coesão e coerência',
  'Conjunção': 'Conjunções', 'Concordância (Verbal e Nominal)': 'Concordância verbal e nominal',
  'Significação de Vocábulo e Expressões': 'Significado de palavras e expressões', 'Crase': 'Crase',
  'Vocábulo "Que"': 'Emprego do "que"', 'Formação e Estrutura das Palavras': 'Formação de palavras',
  'Acentuação': 'Acentuação gráfica', 'Conjugação. Reconhecimento e Emprego dos Modos e Tempos Verbais': 'Tempos e modos verbais',
  'Figuras de Linguagem': 'Figuras de linguagem', 'Colocação Pronominal': 'Colocação pronominal',
  'Orações Subordinadas Adverbiais': 'Orações subordinadas adverbiais', 'Questões Variadas de Classe de Palavras': 'Classes de palavras',
}
def assunto(t):
    t = t.split(' - ', 1)[-1].strip()
    if t in ASSUNTO: return ASSUNTO[t]
    t = re.sub(r'\s*\(.*?\)\s*', ' ', t).strip().rstrip('.')
    return (t[:1].upper() + t[1:].lower())[:120] if t else 'Língua Portuguesa geral'

def junta(bloco):  # linhas de um bloco viram um parágrafo
    linhas = [l.strip() for l in bloco.replace('\xa0', ' ').split('\n') if l.strip()]
    return ' '.join(linhas)

FONTE = re.compile(r'(Disponível em|Adaptado de|Acesso em|Fonte:|Texto adaptado|Extraído de|Retirado de)', re.I)

questoes, textos, problemas = [], {}, []
for arq in sorted(glob.glob(os.path.join(ENTRADA, '*.pdf'))):
    doc = fitz.open(arq)
    itens = []  # (pagina, y, tipo, conteudo)
    for i, pg in enumerate(doc):
        for b in pg.get_text('blocks'):
            t = b[4].strip()
            if not t or any(r.search(t) for r in RUIDO): continue
            itens.append((i, b[1], 'txt', t, b))
        for inf in pg.get_image_info():
            x0, y0, x1, y1 = inf['bbox']
            if x1 - x0 >= 80 and y1 - y0 >= 40: itens.append((i, y0, 'img', inf['bbox'], None))
    itens.sort(key=lambda x: (x[0], round(x[1] / 3), x[4][0] if x[4] else 0))
    # gabarito do arquivo
    k = next((j for j, x in enumerate(itens) if x[2] == 'txt' and x[3] == 'Gabarito'), None)
    if k is None:
        print(f'Pulado (não é caderno com gabarito no fim): {os.path.basename(arq)}')
        continue
    gab = dict(re.findall(r'(\d+)\)\s*([A-EX])', ' '.join(x[3] for x in itens[k:] if x[2] == 'txt')))
    itens = itens[:k]
    # separa por questão
    blocos, atual = [], None
    for x in itens:
        if x[2] == 'txt' and MARCA.match(x[3]):
            atual = []; blocos.append(atual); continue
        if atual is not None: atual.append(x)
    for bl in blocos:
        txt = [x for x in bl if x[2] == 'txt']
        todo = '\n\n'.join(x[3].replace('\xa0', ' ').strip() for x in txt)
        linhas = todo.split('\n')
        cab = [l.strip() for l in linhas if l.strip()][:2]
        prova, ass = cab[0], cab[1]
        resto = todo[todo.index(ass) + len(ass):].strip()
        m = re.match(r'^(\d+)\)\s*', resto)
        if not m: problemas.append((arq, None, 'sem número')); continue
        num = m.group(1); resto = resto[m.end():]
        mm = list(re.finditer(r'(?m)^\s*a\)\s', resto))
        if not mm: problemas.append((arq, num, 'sem alternativas')); continue
        ini = mm[-1].start()
        alts_txt, antes = resto[ini:], resto[:ini]
        pedacos = re.split(r'(?m)^\s*([a-e])\)\s*', alts_txt)[1:]
        alts = dict(zip(pedacos[0::2], [junta(p) for p in pedacos[1::2]]))
        if list(alts.keys()) not in (['a', 'b', 'c', 'd', 'e'], ['a', 'b', 'c', 'd']): problemas.append((arq, num, f'alternativas {list(alts.keys())}')); continue
        enun = [junta(p) for p in re.split(r'\n\s*\n', antes) if p.strip()]
        idx = max([i for i, p in enumerate(enun) if FONTE.search(p)] or [-1])
        tb = None
        if 0 <= idx < len(enun) - 1:
            base, comando = enun[:idx + 1], enun[idx + 1:]
            tb_txt = '\n\n'.join(base)
            cod = 'TB-' + h(re.sub(r'\W+', '', tb_txt.lower()), 10)
            textos.setdefault(cod, {'codigo': cod, 'texto': tb_txt, 'figuras': []})
            tb = cod
        else:
            comando = enun
        letra = gab.get(num)
        if not letra or letra == 'X': problemas.append((arq, num, f'gabarito {letra}')); continue
        # prova de origem
        partes_p = prova.split(' - ', 1)
        banca = 'Instituto AOCP' if 'AOCP' in partes_p[0] else partes_p[0].strip()
        seg = partes_p[1].split('/') if len(partes_p) > 1 else ['']
        ano = int(seg[-1]) if seg[-1].strip().isdigit() else None
        orgao = seg[1].strip() if len(seg) > 2 else seg[0]
        cargo = ' · '.join([re.sub(r'\s*\(.*?\)', '', seg[0]).strip()] + [s.strip().strip('"') for s in seg[2:-1] if s.strip()])
        prova_cod = f"AOCP-{slug(orgao, 16)}-{ano or 'SA'}-{slug(cargo, 10)}".strip('-')[:40].strip('-')
        enun_txt = '\n\n'.join(comando)
        codigo = f"{prova_cod[:33]}-{h(enun_txt + alts['a'])}"
        figs = [x for x in bl if x[2] == 'img']
        q = {'codigo': codigo, 'prova': prova_cod, 'banca': banca, 'orgao': orgao, 'cargo': cargo[:80], 'ano': ano,
             'disciplina': 'Língua Portuguesa', 'assunto': assunto(ass), 'texto_base': tb,
             'enunciado': enun_txt, 'alternativas': {k.upper(): v for k, v in alts.items()}, 'resposta': letra, 'figuras': [],
             '_figs': [(arq, x[0], x[3]) for x in figs]}
        questoes.append(q)

# figuras: recorta cada imagem e coloca no começo do texto-base (ou do enunciado)
docs = {}
for q in questoes:
    for n, (arq, pag, bbox) in enumerate(q.pop('_figs'), 1):
        docs.setdefault(arq, fitz.open(arq))
        pix = docs[arq][pag].get_pixmap(clip=fitz.Rect(bbox), matrix=fitz.Matrix(2, 2))
        nome = f"{q['codigo'].lower()}-fig{n}.png"
        pix.save(f'{SAIDA}/figuras/{nome}')
        q['figuras'].append(nome)
    if q['figuras']:
        marcas = '\n\n'.join(f'[[fig:{i}]]' for i in range(1, len(q['figuras']) + 1))
        q['enunciado'] = marcas + '\n\n' + q['enunciado']
        q['figuras'] = [f'figuras/{f}' for f in q['figuras']]

# códigos repetidos (mesma questão em dois cadernos)
vistos, unicas = set(), []
for q in questoes:
    if q['codigo'] in vistos: continue
    vistos.add(q['codigo']); unicas.append(q)
json.dump({'questoes': unicas, 'textos': list(textos.values()), 'problemas': problemas}, open(os.path.join(SAIDA, 'extraido.json'), 'w'), ensure_ascii=False, indent=1)
print('questões:', len(unicas), '| repetidas:', len(questoes) - len(unicas), '| textos-base:', len(textos), '| com figura:', sum(1 for q in unicas if q['figuras']), '| problemas:', len(problemas))
for p in problemas[:15]: print(' ', os.path.basename(p[0])[-12:], p[1], p[2])
print(collections.Counter(q['resposta'] for q in unicas))
