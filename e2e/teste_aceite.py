"""
Teste de aceite ponta a ponta do Respira (etapa 7), no navegador real.

Roda contra o ambiente local OU contra as URLs publicadas:
    pip install playwright && playwright install chromium
    python e2e/teste_aceite.py http://localhost:4173
    python e2e/teste_aceite.py https://respira.vercel.app     # depois do deploy

Usa só pessoas fictícias. Em produção, rode logo após `npm run popular` em um banco novo
(o teste consome os estudantes 2026100005 e 2026100010, que os seeds deixam sem triagem).
Screenshots vão para docs/telas/.
"""
import re
import sys
from pathlib import Path

from playwright.sync_api import Page, expect, sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173").rstrip("/")
TELAS = Path(__file__).resolve().parent.parent / "docs" / "telas"
ESPERA_RENDER_MS = 90_000  # o Render gratuito pode levar ~1 min para acordar
resultados: list[tuple[str, bool, str]] = []


def criterio(nome: str):
    def decorar(funcao):
        def executar(pagina: Page):
            try:
                funcao(pagina)
                resultados.append((nome, True, ""))
            except Exception as erro:  # noqa: BLE001 — queremos o relatório completo
                resultados.append((nome, False, str(erro).splitlines()[0]))
                pagina.screenshot(path=str(TELAS / f"falha-{len(resultados)}.png"))
        return executar
    return decorar


def entrar(pagina: Page, nome: str):
    pagina.goto(f"{BASE}/entrar")
    pagina.get_by_role("button", name=re.compile(nome)).click(timeout=ESPERA_RENDER_MS)
    pagina.wait_for_url(lambda url: "/entrar" not in url)


def sair(pagina: Page):
    pagina.get_by_role("button", name="Sair").click()


@criterio("Etapa 2 · /status mostra 'API OK · Banco OK' consultando o banco pela API")
def status(pagina: Page):
    pagina.goto(f"{BASE}/status")
    expect(pagina.get_by_text("API OK · Banco OK")).to_be_visible(timeout=ESPERA_RENDER_MS)
    pagina.screenshot(path=str(TELAS / "01-status.png"))


@criterio("US-02 · recusar o termo não coleta nada e oferece ajuda")
def recusa(pagina: Page):
    entrar(pagina, "Joana Teles")
    pagina.get_by_role("button", name="Não aceito").click()
    expect(pagina.get_by_text("Nenhuma resposta foi registrada")).to_be_visible()
    principal = pagina.get_by_role("main")
    expect(principal.get_by_role("link", name="CVV 188")).to_have_attribute("href", "tel:188")
    sair(pagina)


@criterio("US-02/03/04/05 · aceitar, responder com item 9 >= 1 e ver resultado de crise")
def triagem_com_crise(pagina: Page):
    entrar(pagina, "Elisa Rocha")
    expect(pagina.get_by_role("heading", name="Antes de começar")).to_be_visible()
    pagina.screenshot(path=str(TELAS / "02-consentimento.png"), full_page=True)
    pagina.get_by_role("button", name="Aceito e quero responder").click()
    for numero in range(1, 17):
        expect(pagina.get_by_text(f"{numero} de 16")).to_be_visible()
        opcao = "Vários dias" if numero in (1, 2, 9) else "Nenhuma vez"
        pagina.get_by_role("radio", name=opcao).check()
        if numero == 5:
            pagina.screenshot(path=str(TELAS / "03-triagem.png"))
        botao = "Ver meu resultado" if numero == 16 else "Próxima"
        pagina.get_by_role("button", name=botao).click()
    expect(pagina.get_by_role("heading", name=re.compile("não precisa passar por isso sozinho"))).to_be_visible()
    expect(pagina.get_by_text(re.compile("não um diagnóstico"))).to_be_visible()
    pagina.screenshot(path=str(TELAS / "04-resultado-crise.png"), full_page=True)
    sair(pagina)


@criterio("US-05/06 · crises antes de qualquer outro caso; a psicologia registra o contato")
def fila(pagina: Page):
    entrar(pagina, "Helena Prado")
    casos = pagina.get_by_role("article")
    expect(casos.first).to_be_visible()
    marcas = [("Alerta de crise" in texto) for texto in casos.all_inner_texts()]
    assert marcas == sorted(marcas, reverse=True), f"crise fora do topo: {marcas}"
    caso_elisa = casos.filter(has_text="Elisa Rocha")
    expect(caso_elisa).to_contain_text("Alerta de crise")
    pagina.screenshot(path=str(TELAS / "05-fila.png"), full_page=True)
    total = casos.count()
    caso_elisa.get_by_role("button", name="Registrar contato").click()
    pagina.get_by_label(re.compile("Como foi o contato com Elisa")).fill("Ligação feita; acolhimento agendado.")
    pagina.get_by_role("button", name="Salvar contato").click()
    expect(casos).to_have_count(total - 1)
    expect(casos.filter(has_text="Elisa Rocha")).to_have_count(0)
    sair(pagina)


@criterio("US-08 · revogar o consentimento bloqueia nova triagem")
def revogacao(pagina: Page):
    entrar(pagina, "Elisa Rocha")
    pagina.get_by_role("link", name="Privacidade").click()
    expect(pagina.get_by_text(re.compile("Equipe avisada com prioridade máxima"))).to_be_visible()
    pagina.get_by_role("button", name="Revogar consentimento").click()
    pagina.get_by_role("button", name="Sim, revogar consentimento").click()
    expect(pagina.get_by_text(re.compile("não tem consentimento ativo"))).to_be_visible()
    pagina.screenshot(path=str(TELAS / "06-privacidade.png"), full_page=True)
    pagina.goto(f"{BASE}/inicio")
    expect(pagina.get_by_role("heading", name="Antes de começar")).to_be_visible()
    sair(pagina)


@criterio("Acessibilidade · triagem utilizável só pelo teclado")
def teclado(pagina: Page):
    entrar(pagina, "Elisa Rocha")
    pagina.get_by_role("button", name="Aceito e quero responder").click()
    expect(pagina.get_by_text("1 de 16")).to_be_visible()
    pagina.keyboard.press("Tab")
    pagina.keyboard.press("Space")
    pagina.keyboard.press("Enter")
    expect(pagina.get_by_text("2 de 16")).to_be_visible()


def main():
    TELAS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        pagina = navegador.new_page(viewport={"width": 1100, "height": 800}, locale="pt-BR")
        for teste in (status, recusa, triagem_com_crise, fila, revogacao, teclado):
            teste(pagina)
        celular = navegador.new_page(viewport={"width": 390, "height": 844}, locale="pt-BR")
        entrar(celular, "Ana Beatriz")
        celular.get_by_text("1 de 16").wait_for(timeout=ESPERA_RENDER_MS)
        celular.screenshot(path=str(TELAS / "07-triagem-celular.png"))
        navegador.close()
    print(f"\nTeste de aceite em {BASE}\n")
    for nome, ok, detalhe in resultados:
        print(f"[{'PASSOU' if ok else 'FALHOU'}] {nome}" + (f"\n         {detalhe}" if detalhe else ""))
    sys.exit(0 if all(ok for _, ok, _ in resultados) else 1)


if __name__ == "__main__":
    main()
