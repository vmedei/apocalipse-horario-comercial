// @ts-check
// Ponto de entrada do jogo.

// Importado primeiro: os módulos são avaliados em ordem, então o painel
// já está ouvindo quando os outros arquivos carregam.
import './debug/erros.js';

import './estilos/tema.css';
import './estilos/base.css';
import './estilos/telas.css';
import './estilos/jogo.css';
import './estilos/debug.css';
import './estilos/sala3d.css';

import { registrarTela, irPara } from './roteador.js';
import { telaMenu } from './telas/menu.js';
import { telaJogo } from './telas/jogo.js';
import { telaSobre } from './telas/sobre.js';
import { telaDemitido } from './telas/demitido.js';
import { telaRelatorio } from './telas/relatorio.js';
import { telaJornal } from './telas/jornal.js';
import { telaInvestimentos } from './telas/investimentos.js';
import { telaFinal } from './telas/final.js';
import { telaDebriefing } from './telas/debriefing.js';
import { novaSemana } from './fluxo.js';
import { ouvir } from './eventos.js';
import { instalarPainelDebug } from './debug/painel.js';
import { estado, parametros } from './estado.js';
import { textoVersao } from './versao.js';
import { deveUsar3D, temWebGL } from './cena3d/suporte.js';

registrarTela('menu', telaMenu);
registrarTela('jogo', telaJogo);
registrarTela('sobre', telaSobre);
registrarTela('demitido', telaDemitido);
registrarTela('relatorio', telaRelatorio);
registrarTela('jornal', telaJornal);
registrarTela('investimentos', telaInvestimentos);
registrarTela('final', telaFinal);
registrarTela('debriefing', telaDebriefing);

// A classe dia-N no <body> muda as cores (esquentam a cada dia).
const aplicarClasseDoDia = () => {
  document.body.classList.remove('dia-1', 'dia-2', 'dia-3', 'dia-4', 'dia-5');
  document.body.classList.add(`dia-${estado.dia}`);
};
aplicarClasseDoDia();
ouvir('estado_mudou', aplicarClasseDoDia);

const rodape = document.getElementById('rodape-versao');
if (rodape) rodape.textContent = textoVersao();

instalarPainelDebug();

// ?dia=N pula o menu e começa a semana naquele dia (pelo jornal da manhã).
if (parametros.dia) novaSemana(parametros.dia);
else irPara('menu');

// Sala 3D (série V): baixada só depois que o jogo já abriu, e só se o navegador desenha 3D.
// Sem ela (ou com ?sem3d), o jogo segue no visual 2D.
if (deveUsar3D(parametros, temWebGL())) {
  import('./cena3d/cena.js')
    .then((m) => m.instalarSala())
    .catch((erro) => console.warn('Sala 3D indisponível; seguindo em 2D.', erro));
}
