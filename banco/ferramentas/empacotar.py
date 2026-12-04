# Monta o pacote de importação do painel (questoes.json + figuras em WebP) a partir do extraido.json
# uso: python3 empacotar.py PASTA_DE_SAIDA_DA_EXTRACAO NOME_DO_PACOTE
import json, os, re, sys, shutil, zipfile
from PIL import Image

origem = sys.argv[1] if len(sys.argv) > 1 else './saida'
nome = sys.argv[2] if len(sys.argv) > 2 else 'pacote'
d = json.load(open(os.path.join(origem, 'extraido.json')))
qs = d['questoes']
usados = {q['texto_base'] for q in qs if q.get('texto_base')}
textos = [t for t in d['textos'] if t['codigo'] in usados]
destino = os.path.join(origem, nome)
shutil.rmtree(destino, ignore_errors=True); os.makedirs(destino)

saida = []
for q in qs:
    figs = []
    for f in q.get('figuras', []):
        base = os.path.splitext(os.path.basename(f))[0] + '.webp'
        Image.open(os.path.join(origem, f)).convert('RGB').save(os.path.join(destino, base), 'WEBP', quality=82, method=6)
        figs.append(base)
    saida.append({**{k: v for k, v in q.items() if k != 'figuras'}, 'tipo': 'multipla', 'origem': 'prova', 'figuras': figs})

# conferências antes de entregar
erros = []
for q in saida:
    if not re.match(r'^[A-Z0-9-]{3,40}$', q['codigo']): erros.append(f"código inválido: {q['codigo']}")
    if q['resposta'] not in q['alternativas']: erros.append(f"{q['codigo']}: gabarito {q['resposta']} sem alternativa")
    if len(q['alternativas']) not in (4, 5): erros.append(f"{q['codigo']}: {len(q['alternativas'])} alternativas")
    if not q.get('disciplina'): erros.append(f"{q['codigo']}: sem disciplina")
if erros:
    print('PROBLEMAS (corrija antes de entregar):'); [print(' -', e) for e in erros[:30]]; sys.exit(1)

json.dump({'prova': {'banca': saida[0]['banca'] if saida else '', 'tipo': 'multipla', 'origem': 'prova'},
           'textos_base': textos, 'questoes': saida}, open(os.path.join(destino, 'questoes.json'), 'w'), ensure_ascii=False, indent=1)
with zipfile.ZipFile(destino + '.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in os.listdir(destino): z.write(os.path.join(destino, f), f)
print(f'{len(saida)} questões · {len(textos)} textos-base · {sum(len(q["figuras"]) for q in saida)} figuras → {destino}.zip')
