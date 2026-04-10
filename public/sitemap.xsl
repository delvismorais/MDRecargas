<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" 
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">

<xsl:template match="/">
<html>
<head>
    <title>Sitemap Visual Avançado</title>
    <style>
        :root {
            --bg-color: #1a1e2c;
            --line-color: #4a5568;
            --col-products: #ffccbc; /* Salmão/Laranja claro */
            --col-partners: #f8bbd0; /* Rosa claro */
            --col-support: #c8e6c9;  /* Verde claro */
            --col-about: #ff8a80;    /* Vermelho pastel */
            --col-contact: #ffffff;  /* Branco */
        }

        body {
            margin: 0;
            padding: 40px;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background-color: var(--bg-color);
            color: #333;
            display: flex;
            flex-direction: column;
            align-items: center;
        }

        /* Título Principal */
        .home-node {
            background: white;
            padding: 20px 80px;
            border-radius: 4px;
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 2px;
            margin-bottom: 60px;
            position: relative;
            box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        }

        /* Linha horizontal principal */
        .home-node::after {
            content: '';
            position: absolute;
            bottom: -30px;
            left: 50%;
            width: 85%;
            height: 2px;
            background: var(--line-color);
            transform: translateX(-50%);
        }

        .grid-container {
            display: flex;
            justify-content: center;
            gap: 20px;
            position: relative;
            width: 100%;
            max-width: 1200px;
        }

        /* Colunas de Categoria */
        .category-col {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            position: relative;
        }

        /* Linhas verticais que saem da horizontal principal */
        .category-col::before {
            content: '';
            position: absolute;
            top: -30px;
            width: 2px;
            height: 30px;
            background: var(--line-color);
        }

        .header-card {
            width: 100%;
            padding: 20px 10px;
            border-radius: 15px;
            text-align: center;
            font-weight: bold;
            margin-bottom: 20px;
            min-height: 80px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }

        .header-card span { font-size: 14px; text-transform: uppercase; }
        .header-card small { font-size: 10px; font-weight: normal; opacity: 0.7; margin-top: 5px; }

        /* Cores das Colunas */
        .col-1 .header-card { background-color: var(--col-products); }
        .col-2 .header-card { background-color: var(--col-partners); }
        .col-3 .header-card { background-color: var(--col-support); }
        .col-4 .header-card { background-color: var(--col-about); }

        /* Links (Sub-páginas) */
        .links-list { width: 100%; }
        
        .url-item {
            background: rgba(255,255,255,0.1);
            margin-bottom: 8px;
            border-radius: 20px;
            padding: 8px 15px;
            display: flex;
            align-items: center;
            transition: all 0.3s ease;
            text-decoration: none;
            border: 1px solid transparent;
        }

        .url-item:hover {
            background: rgba(255,255,255,0.2);
            transform: translateX(5px);
            border-color: rgba(255,255,255,0.3);
        }

        .dot {
            width: 10px;
            height: 10px;
            background: #444;
            border-radius: 50%;
            margin-right: 10px;
            flex-shrink: 0;
        }

        .url-text {
            color: #eee;
            font-size: 11px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        /* Footer (Simulando a imagem) */
        .footer-sim {
            margin-top: 80px;
            width: 100%;
            border-top: 1px solid var(--line-color);
            padding-top: 20px;
            display: flex;
            justify-content: space-around;
            color: #888;
            font-size: 12px;
        }
    </style>
</head>
<body>

    <div class="home-node">HOME PAGE</div>

    <div class="grid-container">
        <!-- PRODUTOS -->
        <div class="category-col col-1">
            <div class="header-card">
                <span>PRODUCTS</span>
                <small>Landing page and filters</small>
            </div>
            <div class="links-list">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'/produto') or contains(s:loc,'produtos')]">
                    <a class="url-item" href="{s:loc}">
                        <div class="dot"></div>
                        <span class="url-text"><xsl:value-of select="substring-after(s:loc, '.shop/')""")/>></span>
                    </a>
                </xsl:for-each>
            </div>
        </div>

        <!-- BLOG / PARCEIROS -->
        <div class="category-col col-2">
            <div class="header-card">
                <span>BLOG</span>
                <small>Notícias e Artigos</small>
            </div>
            <div class="links-list">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'/blog')]">
                    <a class="url-item" href="{s:loc}">
                        <div class="dot"></div>
                        <span class="url-text"><xsl:value-of select="substring-after(s:loc, '/blog/')""")/>></span>
                    </a>
                </xsl:for-each>
            </div>
        </div>

        <!-- SUPORTE -->
        <div class="category-col col-3">
            <div class="header-card">
                <span>SUPPORT</span>
                <small>Central de Ajuda</small>
            </div>
            <div class="links-list">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'suporte') or contains(s:loc,'contato')]">
                    <a class="url-item" href="{s:loc}">
                        <div class="dot"></div>
                        <span class="url-text"><xsl:value-of select="s:loc""")/>></span>
                    </a>
                </xsl:for-each>
            </div>
        </div>

        <!-- LEGAL -->
        <div class="category-col col-4">
            <div class="header-card">
                <span>LEGAL</span>
                <small>Termos e Políticas</small>
            </div>
            <div class="links-list">
                <xsl:for-each select="s:urlset/s:url[contains(s:loc,'privacidade') or contains(s:loc,'termos')]">
                    <a class="url-item" href="{s:loc}">
                        <div class="dot"></div>
                        <span class="url-text"><xsl:value-of select="s:loc""")/>></span>
                    </a>
                </xsl:for-each>
            </div>
        </div>
    </div>

    <div class="footer-sim">
        <div>• Store Locations</div>
        <div>• News</div>
        <div>• Instagram</div>
        <div>• Facebook</div>
    </div>

</body>
</html>
</xsl:template>
</xsl:stylesheet>
