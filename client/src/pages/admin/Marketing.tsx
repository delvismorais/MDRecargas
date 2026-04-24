import { useState, useRef } from "react";
import AdminLayout from "./AdminLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Search, Loader2, Users, Upload, Plus, FileText, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/components/ui/dialog";

export default function AdminMarketing() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dados para cadastro manual
  const [manualContact, setManualContact] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const utils = trpc.useUtils();
  const marketingQuery = trpc.admin.getMarketingData.useQuery();
  const importMutation = trpc.admin.importMarketingContacts.useMutation();

  const filteredData = marketingQuery.data?.filter(
    (item) =>
      (item.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.phone || "").toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const exportToCSV = () => {
    if (!filteredData.length) return;

    const headers = ["Nome", "Email", "Telefone", "Origem"];
    const csvContent = [
      headers.join(","),
      ...filteredData.map((item) =>
        [
          `"${item.name || ""}"`,
          `"${item.email || ""}"`,
          `"${item.phone || ""}"`,
          `"${Array.isArray(item.source) ? item.source.join(" | ") : item.source}"`
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `marketing_data_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Lista exportada com sucesso!");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportLoading(true);
    try {
      const text = await file.text();
      const lines = text.split("\n").filter(line => line.trim());
      const contacts: any[] = [];

      // Pular cabeçalho se existir (detecta se a primeira linha contém "nome" ou "email")
      const firstLine = lines[0].toLowerCase();
      const hasHeader = firstLine.includes("nome") || firstLine.includes("email") || firstLine.includes("numero") || firstLine.includes("telefone");
      const startIdx = hasHeader ? 1 : 0;

      for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Suporta vírgula, ponto-e-vírgula ou tabulação
        const parts = line.split(/[,;\t]/).map(p => p.trim().replace(/^["']|["']$/g, ''));
        
        if (parts.length >= 1) {
          // Mapeamento: Nome, Numero/Telefone, Email
          // Se tiver 3 partes, assume Nome, Telefone, Email
          // Se tiver 2 partes, tenta identificar se é Nome/Telefone ou Nome/Email
          let name = "", phone = "", email = "";
          
          if (parts.length >= 3) {
            name = parts[0];
            phone = parts[1];
            email = parts[2];
          } else if (parts.length === 2) {
            name = parts[0];
            if (parts[1].includes("@")) {
              email = parts[1];
            } else {
              phone = parts[1];
            }
          } else {
            // Apenas uma parte, tenta ver o que é
            if (parts[0].includes("@")) {
              email = parts[0];
            } else if (/^\+?\d+$/.test(parts[0].replace(/\s/g, ""))) {
              phone = parts[0];
            } else {
              name = parts[0];
            }
          }

          if (name || email || phone) {
            contacts.push({ name, email, phone, source: "Importado" });
          }
        }
      }

      if (contacts.length > 0) {
        await importMutation.mutateAsync(contacts);
        toast.success(`${contacts.length} contatos importados com sucesso!`);
        utils.admin.getMarketingData.invalidate();
        setIsImportDialogOpen(false);
      } else {
        toast.error("Nenhum contato válido encontrado no arquivo.");
      }
    } catch (error) {
      console.error("Erro ao importar:", error);
      toast.error("Erro ao processar o arquivo.");
    } finally {
      setImportLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleManualSubmit = async () => {
    if (!manualContact.name && !manualContact.email && !manualContact.phone) {
      toast.error("Preencha pelo menos um campo.");
      return;
    }

    setImportLoading(true);
    try {
      await importMutation.mutateAsync([{ ...manualContact, source: "Manual" }]);
      toast.success("Contato adicionado com sucesso!");
      utils.admin.getMarketingData.invalidate();
      setManualContact({ name: "", email: "", phone: "" });
      setIsManualDialogOpen(false);
    } catch (error) {
      toast.error("Erro ao adicionar contato.");
    } finally {
      setImportLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6 text-blue-600" />
              Gestão de Marketing
            </h1>
            <p className="text-muted-foreground">
              Centralize todos os contatos do site e importe novas listas.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Dialog open={isManualDialogOpen} onOpenChange={setIsManualDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Adicionar Manual
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Contato Manualmente</DialogTitle>
                  <DialogDescription>Insira os dados do novo contato para a lista de marketing.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome</Label>
                    <Input 
                      id="name" 
                      value={manualContact.name} 
                      onChange={(e) => setManualContact({...manualContact, name: e.target.value})}
                      placeholder="Nome completo"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefone / WhatsApp</Label>
                    <Input 
                      id="phone" 
                      value={manualContact.phone} 
                      onChange={(e) => setManualContact({...manualContact, phone: e.target.value})}
                      placeholder="Ex: +244 923..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input 
                      id="email" 
                      type="email"
                      value={manualContact.email} 
                      onChange={(e) => setManualContact({...manualContact, email: e.target.value})}
                      placeholder="exemplo@email.com"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="ghost" onClick={() => setIsManualDialogOpen(false)}>Cancelar</Button>
                  <Button onClick={handleManualSubmit} disabled={importLoading}>
                    {importLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Salvar Contato
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Upload className="h-4 w-4" />
                  Importar CSV/TXT
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Importar Lista de Contatos</DialogTitle>
                  <DialogDescription>
                    Carregue um arquivo CSV ou TXT. O sistema tentará identificar Nome, Telefone e E-mail.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-8 flex flex-col items-center justify-center border-2 border-dashed rounded-lg border-muted-foreground/25 bg-muted/50">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-sm text-muted-foreground mb-4 text-center px-4">
                    Formatos aceitos: .csv, .txt<br/>
                    Colunas sugeridas: Nome, Telefone, Email
                  </p>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                  />
                  <Button 
                    onClick={() => fileInputRef.current?.click()} 
                    disabled={importLoading}
                    className="gap-2"
                  >
                    {importLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    Selecionar Arquivo
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Button onClick={exportToCSV} disabled={!filteredData.length} className="gap-2 bg-green-600 hover:bg-green-700">
              <Download className="h-4 w-4" />
              Exportar CSV
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome, email ou telefone..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {marketingQuery.isLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600 mb-2" />
                <p className="text-muted-foreground">Carregando dados...</p>
              </div>
            ) : filteredData.length > 0 ? (
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>Origem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredData.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.name || "N/A"}</TableCell>
                        <TableCell>{item.email || "N/A"}</TableCell>
                        <TableCell>{item.phone || "N/A"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {Array.isArray(item.source) ? (
                              item.source.map((s, i) => (
                                <span key={i} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                  {s}
                                </span>
                              ))
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                {item.source === 'user' ? 'Usuário' : 
                                 item.source === 'order' ? 'Pedido' : 
                                 item.source === 'comment' ? 'Comentário' : 
                                 item.source === 'newsletter' ? 'Newsletter' : 
                                 item.source === 'manual' ? 'Manual' : item.source}
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12 border rounded-md border-dashed">
                <p className="text-muted-foreground">Nenhum dado encontrado.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
