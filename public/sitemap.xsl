<?xml version="1.0" encoding="UTF-8"?>

<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">

<xsl:template match="/">

<html>
<head>

<title>Sitemap Visual Advanced</title>

<style>

/* ===================== GLOBAL ===================== */
body{
margin:0;
font-family: Arial, sans-serif;
background: radial-gradient(circle at top, #0b1220, #05070f);
color:#fff;
overflow-x:hidden;
}

/* ===================== HEADER ===================== */
.header{
text-align:center;
padding:25px 10px;
}

.title{
font-size:28px;
font-weight:bold;
letter-spacing:1px;
}

.subtitle{
opacity:0.7;
font-size:13px;
margin-top:5px;
}

/* ===================== SEARCH ===================== */
.search-box{
display:flex;
justify-content:center;
margin:20px 0 40px 0;
}

.search-box input{
width:320px;
padding:12px;
border-radius:10px;
border:1px solid #2b3a55;
background:#0f172a;
color:white;
outline:none;
}

/* ===================== MAP AREA ===================== */
.map{
display:flex;
justify-content:center;
flex-wrap:wrap;
gap:25px;
position:relative;
padding:20px;
}

/* connector glow lines (visual only) */
.map:before{
content:"";
position:absolute;
width:80%;
height:2px;
background:linear-gradient(90deg,transparent,#3b82f6,transparent);
top:50%;
left:10%;
opacity:0.2;
}

/* ===================== NODE ===================== */
.node{
width:220px;
background:rgba(30,41,59,0.85);
backdrop-filter: blur(8px);
border:1px solid #334155;
border-radius:14px;
padding:15px;
transition:0.25s;
position:relative;
}

.node:hover{
transform:translateY(-5px) scale(1.02);
border-color:#60a5fa;
box-shadow:0 10px 30px rgba(59,130,246,0.25);
}

/* node header */
.node-title{
font-weight:bold;
font-size:14px;
color:#93c5fd;
display:flex;
justify-content:space-between;
margin-bottom:10px;
}

/* count badge */
.count{
background:#1d4ed8;
padding:2px 8px;
border-radius:20px;
font-size:11px;
}

/* links */
a{
display:block;
color:#e2e8f0;
text-decoration:none;
font-size:12px;
padding:5px;
border-radius:6px;
word-break:break-word;
transition:0.2s;
}

a:hover{
background:#1e40af;
color:white;
}

/* hide class for search */
.hidden{
display:none;
}

</style>

<script>

/* ===================== SEARCH FILTER ===================== */
function searchSitemap(){
let input = document.getElementById("search").value.toLowerCase();
let links = document.querySelectorAll("a");

links.forEach(link => {
if(link.textContent.toLowerCase().includes(input)){
link.classList.remove("hidden");
}else{
link.classList.add("hidden");
}
});
}

</script>

</head>

<body>

<div class="header">
<div class="title">SITEMAP MAP</div>
<div class="subtitle">Interactive visual structure of your site</div>
</div>

<div class="search-box">
<input id="search" onkeyup="searchSitemap()" placeholder="Search pages..." />
</div>

<div class="map">

<!-- PRODUCTS -->
<div class="node">

<div class="node-title">
PRODUCTS
<span class="count">
<xsl:value-of select="count(s:urlset/s:url[contains(s:loc,'produto') or contains(s:loc,'produtos')])"/>
</span>
</div>

<xsl:for-each select="s:urlset/s:url[contains(s:loc,'produto') or contains(s:loc,'produtos')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>

</div>

<!-- BLOG -->
<div class="node">

<div class="node-title">
BLOG
<span class="count">
<xsl:value-of select="count(s:urlset/s:url[contains(s:loc,'blog')])"/>
</span>
</div>

<xsl:for-each select="s:urlset/s:url[contains(s:loc,'blog')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>

</div>

<!-- SUPPORT -->
<div class="node">

<div class="node-title">
SUPPORT
<span class="count">
<xsl:value-of select="count(s:urlset/s:url[contains(s:loc,'suporte') or contains(s:loc,'contato')])"/>
</span>
</div>

<xsl:for-each select="s:urlset/s:url[contains(s:loc,'suporte') or contains(s:loc,'contato')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>

</div>

<!-- LEGAL -->
<div class="node">

<div class="node-title">
LEGAL
<span class="count">
<xsl:value-of select="count(s:urlset/s:url[contains(s:loc,'privacidade') or contains(s:loc,'termos')])"/>
</span>
</div>

<xsl:for-each select="s:urlset/s:url[contains(s:loc,'privacidade') or contains(s:loc,'termos')]">
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</xsl:for-each>

</div>

</div>

</body>
</html>

</xsl:template>

</xsl:stylesheet>
