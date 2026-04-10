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
body{
margin:0;
font-family: Arial;
background:#1b1f36;
color:#fff;
padding:30px;
}

/* ================= HOME ================= */
.home{
text-align:center;
margin-bottom:50px;
}

.home-box{
display:inline-block;
background:#ffffff;
color:#111;
padding:15px 60px;
border-radius:10px;
font-weight:bold;
position:relative;
}

.home-box:after{
content:"";
position:absolute;
width:2px;
height:40px;
background:#94a3b8;
left:50%;
top:100%;
}

/* ================= GRID ================= */
.grid{
display:flex;
justify-content:center;
gap:20px;
flex-wrap:wrap;
position:relative;
margin-top:40px;
}

.grid:before{
content:"";
position:absolute;
top:-20px;
left:10%;
right:10%;
height:2px;
background:#64748b;
opacity:0.5;
}

/* ================= CARD ================= */
.card{
width:210px;
border-radius:14px;
padding:15px;
box-shadow:0 10px 25px rgba(0,0,0,0.25);
}

/* TITLES */
.card-title{
text-align:center;
font-weight:bold;
margin-bottom:10px;
font-size:14px;
}

/* ================= COLORS (igual ao mock) ================= */
.products{background:#f6c5b7;color:#111;}
.partners{background:#f2a1a1;color:#111;}
.support{background:#bfe6b8;color:#111;}
.about{background:#f7a7b7;color:#111;}
.contact{background:#f9e2e2;color:#111;}

/* ================= LINKS ================= */
.sub a{
display:block;
font-size:11px;
background:rgba(255,255,255,0.35);
margin:6px 0;
padding:6px;
border-radius:6px;
color:#111;
text-decoration:none;
word-break:break-word;
}

.sub a:hover{
background:rgba(0,0,0,0.15);
}

/* RESPONSIVO */
@media(max-width:900px){
.grid{flex-direction:column;align-items:center;}
}

</style>

</head>

<body>

<!-- ================= HOME ================= -->
<div class="home">
<div class="home-box">HOME PAGE</div>
</div>

<!-- ================= GRID ================= -->
<div class="grid">

<!-- PRODUCTS -->
<div class="card products">
<div class="card-title">PRODUTOS</div>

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

<!-- BLOG -->
<div class="card partners">
<div class="card-title">BLOG</div>

<div class="sub">
<xsl:for-each select="s:urlset/s:url[contains(s:loc,'blog')]">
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
<div class="card support">
<div class="card-title">SUPORTE</div>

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
<div class="card about">
<div class="card-title">SOBRE</div>

<div class="sub">
<xsl:for-each select="s:urlset/s:url[contains(s:loc,'sobre') or contains(s:loc,'empresa')]">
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
<div class="card contact">
<div class="card-title">CONTACTO</div>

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
