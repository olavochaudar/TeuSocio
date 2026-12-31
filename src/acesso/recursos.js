// Funções que dependem de mudanças no banco ainda não aplicadas. No desenvolvimento e nos testes aparecem;
// no site ficam desligadas, e nada delas é lido nem gravado. Troque por true só depois de aplicar a mudança.
const emTeste = import.meta.env?.DEV !== false
// 20261231160000_tarefas_equipe.sql
export const comTarefas = emTeste
// 20261231200000_cancelar_e_excluir.sql
export const comConta = emTeste
