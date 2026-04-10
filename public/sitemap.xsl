<?xml version="1.0" encoding="UTF-8"?>

<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"
xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

<xsl:template match="/">

<html>
<head>
<title>Sitemap Premium - recargas.morasio.shop</title>

<style>

/* =========================
   BASE
========================= */
body{
margin:0;
font-family: Inter, Arial, sans-serif;
background: linear-gradient(135deg,#0f172a,#111827);
color:#e5e7eb;
padding:30px;
}

/* =========================
   HEADER
========================= */
.header{
display:flex;
justify-content:space-between;
align-items:center;
margin-bottom:20px;
}

h1{
font-size:26px;
margin:0;
}

.subtitle{
font-size:13px;
color:#94a3b8;
}

/* =========================
   STATS CARDS
========================= */
.stats{
display:grid;
grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
gap:15px;
margin:20px 0;
}

.card{
background:#111827;
border:1px solid #1f2937;
padding:15px;
border-radius:12px;
transition:0.2s;
}

.card:hover{
transform:translateY(-2px);
border-color:#3b82f6;
}

.card-title{
font-size:12px;
color:#94a3b8;
}

.card-value{
font-size:20px;
font-weight:bold;
margin-top:5px;
}

/* =========================
   TABLE
========================= */
table{
width:100%;
border-collapse:collapse;
background:#0b1220;
border-radius:12px;
overflow:hidden;
border:1px solid #1f2937;
}

th{
background:#111827;
text-align:left;
padding:14px;
font-size:12px;
color:#93c5fd;
text-transform:uppercase;
}

td{
padding:14px;
border-top:1px solid #1f2937;
font-size:13px;
}

tr:hover{
background:#111827;
}

/* =========================
   URL
========================= */
a{
color:#60a5fa;
text-decoration:none;
word-break:break-all;
}

a:hover{
text-decoration:underline;
}

/* =========================
   BADGES
========================= */
.badge{
padding:4px 8px;
border-radius:6px;
font-size:11px;
font-weight:bold;
display:inline-block;
}

.high{background:#16a34a;color:white;}
.medium{background:#f59e0b;color:black;}
.low{background:#ef4444;color:white;}

/* =========================
   IMAGE
========================= */
img{
max-width:70px;
border-radius:8px;
border:1px solid #1f2937;
}

/* =========================
   FOOTER TEXT
========================= */
.footer{
margin-top:20px;
font-size:12px;
color:#64748b;
}

</style>

</head>

<body>

<div class="header">
<div>
<h1>XML Sitemap</h1>
<div class="subtitle">recargas.morasio.shop • SEO Index Explorer</div>
</div>
</div>

<!-- STATS -->
<div class="stats">

<div class="card">
<div class="card-title">Total URLs</div>
<div class="card-value">
<xsl:value-of select="count(s:urlset/s:url)"/>
</div>
</div>

<div class="card">
<div class="card-title">Produtos</div>
<div class="card-value">
<xsl:value-of select="count(s:urlset/s:url[contains(s:loc,'/produto/')])"/>
</div>
</div>

<div class="card">
<div class="card-title">Blog Posts</div>
<div class="card-value">
<xsl:value-of select="count(s:urlset/s:url[contains(s:loc,'/blog/')])"/>
</div>
</div>

<div class="card">
<div class="card-title">Categorias</div>
<div class="card-value">
<xsl:value-of select="count(s:urlset/s:url[contains(s:loc,'categoria')])"/>
</div>
</div>

</div>

<!-- TABLE -->
<table>

<tr>
<th>URL</th>
<th>Lastmod</th>
<th>Freq</th>
<th>Priority</th>
<th>Image</th>
</tr>

<xsl:for-each select="s:urlset/s:url">

<tr>

<td>
<a>
<xsl:attribute name="href">
<xsl:value-of select="s:loc"/>
</xsl:attribute>
<xsl:value-of select="s:loc"/>
</a>
</td>

<td>
<xsl:value-of select="s:lastmod"/>
</td>

<td>
<xsl:value-of select="s:changefreq"/>
</td>

<td>

<xsl:choose>
<xsl:when test="s:priority &gt;= 0.8">
<span class="badge high">HIGH</span>
</xsl:when>

<xsl:when test="s:priority &gt;= 0.6">
<span class="badge medium">MID</span>
</xsl:when>

<xsl:otherwise>
<span class="badge low">LOW</span>
</xsl:otherwise>

</xsl:choose>

</td>

<td>

<xsl:if test="image:image/image:loc">
<img>
<xsl:attribute name="src">
<xsl:value-of select="image:image/image:loc"/>
</xsl:attribute>
</img>
</xsl:if>

</td>

</tr>

</xsl:for-each>

</table>

<div class="footer">
Powered by SEO Engine • Visual mode only (ignored by Google crawlers)
</div>

</body>
</html>

</xsl:template>

</xsl:stylesheet>
