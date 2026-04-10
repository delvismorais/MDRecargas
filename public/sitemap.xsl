<!-- SITEMAP XSLT ESTILO DASHBOARD (INSPIRADO NA IMAGEM) -->
<?xml version="1.0" encoding="UTF-8"?>

<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">

<xsl:template match="/">

<html>
<head>
<title>Sitemap Visual - Estrutura do Site</title>

<style>

body{
margin:0;
font-family: Arial;
background:#1b1f36;
color:white;
padding:30px;
}

/* ================= TOPO ================= */
.header{
text-align:center;
margin-bottom:30px;
}

.home{
display:inline-block;
background:white;
color:#111;
padding:15px 40px;
border-radius:10px;
font-weight:bold;
position:relative;
}

/* linha vertical da HOME */
.home:after{
content:"";
position:absolute;
width:2px;
height:40px;
background:#94a3b8;
left:50%;
top:100%;
}

/* ================= GRID PRINCIPAL ================= */
.grid{
display:flex;
justify-content:center;
gap:20px;
margin-top:40px;
flex-wrap:wrap;
position:relative;
}

/* linha horizontal principal */
.grid:before{
content:"";
position:absolute;
top:-20px;
left:10%;
right:10%;
height:2px;
background:#475569;
}

/* ================= CARD PRINCIPAL ================= */
.node{
width:200px;
border-radius:14px;
padding:15px;
text-align:center;
position:relative;
}

.node-title{
font-weight:bold;
margin-bottom:10px;
font-size:14px;
}

/* cores por secção */
.products{background:#f8c9c0;color:#111;}
.partners{background:#f2a7a7;color:#111;}
.support{background:#b8e3b5;color:#111;}
.about{background:#f6a1b1;color:#111;}
.contact{background:#fde2e2;color:#111;}

/* ================= SUB LINKS ================= */
.sub{
margin-top:10px;
font-size:11px;
text-align:left;
}

.sub a{
display:block;
background:rgba(0,0,0,0.08);
margin:5px 0;
padding:5px;
border-radius:6px;
color:#111;
text-decoration:none;
}

.sub a:hover{
background:rgba(0,0,0,0.2);
}

</style>

</head>

<body>

<div class="header">
<div class="home">HOME PAGE</div>
</div>

<div class="grid">

<!-- PRODUCTS -->
<div class="node products">
<div class="node-title">PRODUTOS</div>

<div class="sub">
<xsl:for-each select="s:urlset/s:url[contains(s:loc,'produto')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>
</div>
</div>

<!-- PARTNERS -->
<div class="node partners">
<div class="node-title">PARCEIROS</div>

<div class="sub">
<xsl:for-each select="s:urlset/s:url[contains(s:loc,'parceiro')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>
</div>
</div>

<!-- SUPPORT -->
<div class="node support">
<div class="node-title">SUPORTE</div>

<div class="sub">
<xsl:for-each select="s:urlset/s:url[contains(s:loc,'suporte') or contains(s:loc,'faq') or contains(s:loc,'ajuda')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>
</div>
</div>

<!-- ABOUT -->
<div class="node about">
<div class="node-title">SOBRE</div>

<div class="sub">
<xsl:for-each select="s:urlset/s:url[contains(s:loc,'sobre') or contains(s:loc,'empresa') or contains(s:loc,'quem-somos')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>
</div>
</div>

<!-- CONTACT -->
<div class="node contact">
<div class="node-title">CONTACTO</div>

<div class="sub">
<xsl:for-each select="s:urlset/s:url[contains(s:loc,'contacto') or contains(s:loc,'contato')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>
</div>
</div>

</div>

</body>
</html>

</xsl:template>

</xsl:stylesheet>
