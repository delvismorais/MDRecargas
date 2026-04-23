import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Download, Upload, Search, Trash2, Mail, Phone, User } from "lucide-react";
import AdminLayout from "@/pages/admin/AdminLayout";

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: 'user' | 'order' | 'comment' | 'newsletter' | 'manual';
  sourceId: number;
  createdAt: Date;
}

export default function AdminMarketing() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSource, setFilterSource] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [manualLead, setManualLead] = useState({ name: "", email: "", phone: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: leads = [], refetch, isLoading } = trpc.admin.marketing.getLeads.useQuery();
  const addManualLeadMutation = trpc.admin.marketing.addManualLead.useMutation();
  const deleteLeadMutation = trpc.admin.marketing.deleteLead.useMutation();
  const importLeadsMutation = trpc.admin.marketing.importLeads.useMutation();

  // Filter leads based on search and source
  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.phone && lead.phone.includes(searchTerm));
    
    const matchesSource = filterSource === "all" || lead.source === filterSource;
    
    return matchesSearch && matchesSource;
  });

  const handleAddManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!manualLead.name.trim() || !manualLead.email.trim()) {
      toast.error("Nome e Email são obrigatórios");
      return;
    }

    try {
      await addManualLeadMutation.mutateAsync({
        name: manualLead.name,
        email: manualLead.email,
        phone: manualLead.phone || null,
      });
      
      toast.success("Lead adicionado com sucesso!");
      setManualLead({ name: "", email: "", phone: "" });
      setIsAddDialogOpen(false);
      refetch();
    } catch (error) {
      toast.error("Erro ao adicionar lead");
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!confirm("Tem certeza que deseja deletar este lead?")) return;

    try {
      await deleteLeadMutation.mutateAsync(id);
      toast.success("Lead deletado!");
      refetch();
    } catch (error) {
      toast.error("Erro ao deletar lead");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      const importedLeads: Array<{ name: string; email: string; phone: string | null }> = [];

      lines.forEach((line, index) => {
        // Skip header row if it exists
        if (index === 0 && (line.toLowerCase().includes('nome') || line.toLowerCase().includes('name'))) {
          return;
        }

        // Parse CSV or tab-separated values
        const parts = line.includes(',') ? line.split(',') : line.split('\t');
        
        if (parts.length >= 2) {
          const name = parts[0]?.trim() || '';
          const phone = parts[1]?.trim() || '';
          const email = parts[2]?.trim() || parts[1]?.trim() || '';

          // Validate email
          if (name && (email.includes('@') || phone)) {
            importedLeads.push({
              name,
              email: email.includes('@') ? email : '',
              phone: phone && !phone.includes('@') ? phone : null,
            });
          }
        }
      });

      if (importedLeads.length === 0) {
        toast.error("Nenhum lead válido encontrado no arquivo");
        return;
      }

      importLeadsMutation.mutate(importedLeads, {
        onSuccess: () => {
          toast.success(`${importedLeads.length} leads importados com sucesso!`);
          refetch();
          if (fileInputRef.current) fileInputRef.current.value = '';
        },
        onError: () => {
          toast.error("Erro ao importar leads");
        },
      });
    } catch (error) {
      toast.error("Erro ao processar arquivo");
    }
  };

  const exportToCSV = () => {
    const headers = ['Nome', 'Email', 'Telefone', 'Fonte', 'Data'];
    const rows = filteredLeads.map(lead => [
      `"${lead.name.replace(/"/g, '""')}"`,
      `"${lead.email.replace(/"/g, '""')}"`,
      lead.phone ? `"${lead.phone.replace(/"/g, '""')}"` : '""',
      lead.source,
      new Date(lead.createdAt).toLocaleDateString('pt-BR'),
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadFile(csv, 'leads.csv', 'text/csv');
  };

  const exportToText = () => {
    const lines = [
      '=== LISTA DE LEADS - MARKETING ===',
      `Total de leads: ${filteredLeads.length}`,
      `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
      '',
      ...filteredLeads.map(lead => 
        `Nome: ${lead.name}\nEmail: ${lead.email}\nTelefone: ${lead.phone || 'N/A'}\nFonte: ${lead.source}\nData: ${new Date(lead.createdAt).toLocaleDateString('pt-BR')}\n`
      ),
    ];

    downloadFile(lines.join('\n'), 'leads.txt', 'text/plain');
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const sourceColors: Record<string, string> = {
    user: 'bg-blue-100 text-blue-800',
    order: 'bg-green-100 text-green-800',
    comment: 'bg-purple-100 text-purple-800',
    newsletter: 'bg-orange-100 text-orange-800',
    manual: 'bg-pink-100 text-pink-800',
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h1 className="text-3xl font-bold">Marketing & Leads</h1>
          <div className="flex flex-wrap gap-2">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar Lead
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Lead Manualmente</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddManualLead} className="space-y-4">
                  <div>
                    <Label htmlFor="name">Nome *</Label>
                    <Input
                      id="name"
                      value={manualLead.name}
                      onChange={(e) => setManualLead({ ...manualLead, name: e.target.value })}
                      placeholder="Nome completo"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={manualLead.email}
                      onChange={(e) => setManualLead({ ...manualLead, email: e.target.value })}
                      placeholder="email@exemplo.com"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Telefone (Opcional)</Label>
                    <Input
                      id="phone"
                      value={manualLead.phone}
                      onChange={(e) => setManualLead({ ...manualLead, phone: e.target.value })}
                      placeholder="923000000"
                    />
                  </div>
                  <Button type="submit" className="w-full">Adicionar</Button>
                </form>
              </DialogContent>
            </Dialog>

            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" />
              Importar CSV/TXT
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />

            <Button variant="outline" onClick={exportToCSV}>
              <Download className="mr-2 h-4 w-4" />
              CSV
            </Button>
            <Button variant="outline" onClick={exportToText}>
              <Download className="mr-2 h-4 w-4" />
              TXT
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Label htmlFor="search" className="text-sm">Pesquisar</Label>
                <div className="relative mt-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Nome, email ou telefone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="source" className="text-sm">Filtrar por Fonte</Label>
                <select
                  id="source"
                  value={filterSource}
                  onChange={(e) => setFilterSource(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-md text-sm"
                >
                  <option value="all">Todas as fontes</option>
                  <option value="user">Usuários</option>
                  <option value="order">Pedidos</option>
                  <option value="comment">Comentários</option>
                  <option value="newsletter">Newsletter</option>
                  <option value="manual">Adicionados Manualmente</option>
                </select>
              </div>
            </div>
          </CardHeader>
        </Card>

        <div className="text-sm text-muted-foreground">
          Total de leads: <strong>{filteredLeads.length}</strong>
        </div>

        <div className="space-y-2">
          {isLoading ? (
            <Card className="p-8 text-center">
              <p>Carregando leads...</p>
            </Card>
          ) : filteredLeads.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">Nenhum lead encontrado</p>
            </Card>
          ) : (
            <div className="grid gap-2">
              {filteredLeads.map((lead) => (
                <Card key={lead.id} className="p-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <p className="font-semibold">{lead.name}</p>
                        <span className={`text-xs px-2 py-1 rounded-full ${sourceColors[lead.source] || 'bg-gray-100'}`}>
                          {lead.source}
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Mail className="h-4 w-4" />
                          <a href={`mailto:${lead.email}`} className="hover:underline">{lead.email}</a>
                        </div>
                        {lead.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-4 w-4" />
                            <a href={`tel:${lead.phone}`} className="hover:underline">{lead.phone}</a>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(lead.createdAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteLead(lead.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
