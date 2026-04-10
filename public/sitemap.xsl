<?xml version="1.0" encoding="UTF-8"?>

<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"
xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

<xsl:template match="/">

<html>
<head>

<title>Sitemap Visual Hierárquico</title>

<style>
/* ================= BASE ================= */
body {
    margin: 0;
    font-family: Arial, sans-serif;
    background: #1b1f36;
    color: #fff;
    padding: 30px;
}

/* ================= HOME ================= */
.home {
    text-align: center;
    margin-bottom: 50px;
}

.home-box {
    display: inline-block;
    background: #ffffff;
    color: #111;
    padding: 15px 60px;
    border-radius: 10px;
    font-weight: bold;
    position: relative;
}

.home-box:after {
    content: "";
    position: absolute;
    width: 2px;
    height: 40px;
    background: #94a3b8;
    left: 50%;
    top: 100%;
}

/* ================= GRID ================= */
.grid {
    display: flex;
    justify-content: center;
    gap: 20px;
    flex-wrap: wrap;
    position: relative;
    margin-top: 40px;
}

.grid:before {
    content: "";
    position: absolute;
    top: -20px;
    left: 10%;
    right: 10%;
    height: 2px;
    background: #64748b;
    opacity: 0.5;
}

/* ================= CARD ================= */
.card {
    width: 260px; /* Um pouco mais largo para acomodar os sub-menus */
    border-radius: 14px;
    padding: 15px;
    box-shadow: 0 10px 25px rgba(0,0,0,0.25);
    align-self: flex-start;
}

/* ================= COLORS ================= */
.products { background: #f6c5b7; color: #111; }
.partners { background: #f2a1a1; color: #111; }
.support { background: #bfe6b8; color: #111; }
.about { background: #f7a7b7; color: #111; }
.contact { background: #f9e2e2; color: #111; }

/* ================= ACCORDION (DETAILS/SUMMARY) ================= */
/* Remove a setinha padrão do navegador */
details > summary {
    list-style: none;
    cursor: pointer;
}
details > summary::-webkit-details-marker {
    display: none;
}

/* TITLES / SESSÕES */
.card-title {
    font-weight: bold;
    font-size: 15px;
    text-align: center;
    padding-bottom: 5px;
    border-bottom: 2px solid rgba(0,0,0,0.1);
}
.card-title::after {
    content: '+';
    float: right;
    font-weight: bold;
}
details[open] > .card-title::after {
    content: '-';
}

/* ITENS DENTRO DA SESSÃO */
.sub {
    margin-top: 15px;
}
.item {
    background: rgba(255,255,255,0.4);
    margin: 8px 0;
    border-radius: 6px;
    overflow: hidden;
}
.item-title {
    font-size: 13px;
    font-weight: bold;
    padding: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.item-title:hover {
    background: rgba(0,0,0,0.05);
}
.item-title::after {
    content: '▼';
    font-size: 9px;
    opacity: 0.6;
}
details[open] > .item-title::after {
    content: '▲';
}

/* CONTEÚDO EXPANDIDO (LINK E BOTÃO) */
.item-content {
    background: rgba(255,255,255,0.6);
    padding: 12px;
    text-align: center;
    border-top: 1px solid rgba(0,0,0,0.1);
}
.btn-link {
    display: inline-block;
    background: #1b1f36;
    color: #fff;
    text-decoration: none;
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: bold;
    transition: 0.2s;
}
.btn-link:hover {
    background: #2a3052;
}
.url-text {
    display: block;
    font-size: 10px;
    color: #444;
    margin-top: 8px;
    word-break: break-all;
}

/* RESPONSIVO */
@media(max-width:900px) {
    .grid { flex-direction: column; align-items: center; }
    .card { width: 90%; max-width: 350px; }
}
</style>

</head>

<body>

<div class="home">
    <div class="home-box">HOME PAGE</div>
</div>

<div class="grid">

    <div class="card products">
        <details>
            <summary class="card-title">PRODUTOS</summary>
            <div class="sub">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'produto')]">
                    <details class="item">
                        <summary class="item-title">
                            <span class="item-title-text" data-url="{s:loc}">Carregando...</span>
                        </summary>
                        <div class="item-content">
                            <a class="btn-link" target="_blank" href="{s:loc}">Acessar Produto</a>
                            <span class="url-text"><xsl:value-of select="s:loc"/></span>
                        </div>
                    </details>
                </xsl:for-each>
            </div>
        </details>
    </div>

    <div class="card partners">
        <details>
            <summary class="card-title">BLOG</summary>
            <div class="sub">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'blog')]">
                    <details class="item">
                        <summary class="item-title">
                            <span class="item-title-text" data-url="{s:loc}">Carregando...</span>
                        </summary>
                        <div class="item-content">
                            <a class="btn-link" target="_blank" href="{s:loc}">Ler Artigo</a>
                            <span class="url-text"><xsl:value-of select="s:loc"/></span>
                        </div>
                    </details>
                </xsl:for-each>
            </div>
        </details>
    </div>

    <div class="card support">
        <details>
            <summary class="card-title">SUPORTE</summary>
            <div class="sub">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'suporte') or contains(s:loc,'faq') or contains(s:loc,'ajuda')]">
                    <details class="item">
                        <summary class="item-title">
                            <span class="item-title-text" data-url="{s:loc}">Carregando...</span>
                        </summary>
                        <div class="item-content">
                            <a class="btn-link" target="_blank" href="{s:loc}">Acessar Suporte</a>
                            <span class="url-text"><xsl:value-of select="s:loc"/></span>
                        </div>
                    </details>
                </xsl:for-each>
            </div>
        </details>
    </div>

    <div class="card about">
        <details>
            <summary class="card-title">SOBRE</summary>
            <div class="sub">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'sobre') or contains(s:loc,'empresa')]">
                    <details class="item">
                        <summary class="item-title">
                            <span class="item-title-text" data-url="{s:loc}">Carregando...</span>
                        </summary>
                        <div class="item-content">
                            <a class="btn-link" target="_blank" href="{s:loc}">Ver Página</a>
                            <span class="url-text"><xsl:value-of select="s:loc"/></span>
                        </div>
                    </details>
                </xsl:for-each>
            </div>
        </details>
    </div>

    <div class="card contact">
        <details>
            <summary class="card-title">CONTACTO</summary>
            <div class="sub">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'contacto') or contains(s:loc,'contato')]">
                    <details class="item">
                        <summary class="item-title">
                            <span class="item-title-text" data-url="{s:loc}">Carregando...</span>
                        </summary>
                        <div class="item-content">
                            <a class="btn-link" target="_blank" href="{s:loc}">Falar Connosco</a>
                            <span class="url-text"><xsl:value-of select="s:loc"/></span>
                        </div>
                    </details>
                </xsl:for-each>
            </div>
        </details>
    </div>

</div>

<script>
document.addEventListener('DOMContentLoaded', function() {
    var titles = document.querySelectorAll('.item-title-text');
    // Usando != em vez de menor que para não quebrar a compilação do XML/XSLT
    for(var i = 0; i != titles.length; i++) {
        var url = titles[i].getAttribute('data-url');
        if(url) {
            var parts = url.split('/');
            var lastSegment = parts[parts.length - 1];
            
            // Se o link terminar com barra "/", pega o item anterior
            if(lastSegment === "" <xsl:text disable-output-escaping="yes">&amp;&amp;</xsl:text> parts.length > 1) {
                lastSegment = parts[parts.length - 2];
            }
            
            if(lastSegment) {
                // Remove traços, remove extensões .html ou .php e capitaliza a primeira letra
                var cleanName = lastSegment.replace(/-/g, ' ').replace('.html','').replace('.php','');
                cleanName = decodeURIComponent(cleanName);
                cleanName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
                titles[i].textContent = cleanName;
            } else {
                titles[i].textContent = "Página " + (i + 1);
            }
        }
    }
});
</script>

</body>
</html>

</xsl:template>

</xsl:stylesheet>
