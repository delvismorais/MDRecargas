<?xml version="1.0" encoding="UTF-8"?>

<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"
xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

<xsl:template match="/">

<html>
<head>
<title>Sitemap - recargas.morasio.shop</title>

<style>

body{
font-family: Arial, Helvetica, sans-serif;
background:#f4f6fb;
margin:40px;
color:#333;
}

h1{
font-size:28px;
margin-bottom:10px;
}

.counter{
margin-bottom:20px;
color:#666;
}

table{
width:100%;
border-collapse:collapse;
background:white;
box-shadow:0 2px 10px rgba(0,0,0,0.05);
}

th,td{
padding:12px;
border-bottom:1px solid #eee;
text-align:left;
font-size:14px;
}

th{
background:#2563eb;
color:white;
}

tr:hover{
background:#f1f5ff;
}

a{
color:#2563eb;
text-decoration:none;
}

a:hover{
text-decoration:underline;
}

img{
max-width:80px;
border-radius:6px;
}

</style>

</head>

<body>

<h1>XML Sitemap</h1>

<div class="counter">
Total de URLs: 
<xsl:value-of select="count(s:urlset/s:url)"/>
</div>

<table>

<tr>
<th>URL</th>
<th>Última Modificação</th>
<th>Frequência</th>
<th>Prioridade</th>
<th>Imagem</th>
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
<xsl:value-of select="s:priority"/>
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

</body>

</html>

</xsl:template>

</xsl:stylesheet>
