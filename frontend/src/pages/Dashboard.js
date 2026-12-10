import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import {
  Package,
  Plus,
  Sun,
  Moon,
  LogOut,
  MoreVertical,
  Pencil,
  Trash2,
  Boxes,
  Tags,
  Euro,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const INVENTORY_ICONS = [
  { name: 'Package', icon: Package },
  { name: 'Boxes', icon: Boxes },
  { name: 'FolderOpen', icon: FolderOpen },
];

export default function Dashboard() {
  const [inventories, setInventories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingInventory, setEditingInventory] = useState(null);
  const [deleteInventory, setDeleteInventory] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', icon: 'Package' });
  const [submitting, setSubmitting] = useState(false);

  const { user, logout, getAuthHeader } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [inventoriesRes, statsRes] = await Promise.all([
        axios.get(`${API}/inventories`, getAuthHeader()),
        axios.get(`${API}/stats`, getAuthHeader()),
      ]);
      setInventories(inventoriesRes.data);
      setStats(statsRes.data);
    } catch (error) {
      toast.error('Errore nel caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingInventory) {
        await axios.put(`${API}/inventories/${editingInventory.id}`, formData, getAuthHeader());
        toast.success('Inventario aggiornato!');
      } else {
        await axios.post(`${API}/inventories`, formData, getAuthHeader());
        toast.success('Inventario creato!');
      }
      setDialogOpen(false);
      setEditingInventory(null);
      setFormData({ name: '', description: '', icon: 'Package' });
      fetchData();
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Errore'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteInventory) return;
    try {
      await axios.delete(`${API}/inventories/${deleteInventory.id}`, getAuthHeader());
      toast.success('Inventario eliminato!');
      setDeleteInventory(null);
      fetchData();
    } catch (error) {
      toast.error('Errore durante l\'eliminazione');
    }
  };

  const openEditDialog = (inventory) => {
    setEditingInventory(inventory);
    setFormData({
      name: inventory.name,
      description: inventory.description,
      icon: inventory.icon,
    });
    setDialogOpen(true);
  };

  const openNewDialog = () => {
    setEditingInventory(null);
    setFormData({ name: '', description: '', icon: 'Package' });
    setDialogOpen(true);
  };

  const getIconComponent = (iconName) => {
    const found = INVENTORY_ICONS.find(i => i.name === iconName);
    return found ? found.icon : Package;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-bold tracking-tight hidden sm:block">Inventario</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              data-testid="theme-toggle"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2" data-testid="user-menu">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-semibold text-primary">
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="hidden sm:block">{user?.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={logout} data-testid="logout-btn">
                  <LogOut className="mr-2 h-4 w-4" />
                  Esci
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Package className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tracking-tight">{stats.total_inventories}</p>
                    <p className="text-xs text-muted-foreground">Inventari</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10">
                    <Tags className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tracking-tight">{stats.total_categories}</p>
                    <p className="text-xs text-muted-foreground">Categorie</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/10">
                    <Boxes className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tracking-tight">{stats.total_items}</p>
                    <p className="text-xs text-muted-foreground">Oggetti</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-500/10">
                    <Euro className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tracking-tight font-mono">
                      {stats.total_value.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">Valore Totale</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Inventories Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">I Tuoi Inventari</h2>
            <p className="text-muted-foreground text-sm mt-1">
              Gestisci i tuoi inventari e organizza i tuoi oggetti
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNewDialog} className="shadow-lg shadow-primary/20" data-testid="new-inventory-btn">
                <Plus className="mr-2 h-4 w-4" />
                Nuovo Inventario
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingInventory ? 'Modifica Inventario' : 'Nuovo Inventario'}
                </DialogTitle>
                <DialogDescription>
                  {editingInventory
                    ? 'Modifica le informazioni dell\'inventario'
                    : 'Crea un nuovo inventario per organizzare i tuoi oggetti'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    placeholder="Es. Casa, Ufficio, Garage..."
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="inventory-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Descrizione (opzionale)</Label>
                  <Textarea
                    id="description"
                    placeholder="Descrivi questo inventario..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    data-testid="inventory-description-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Icona</Label>
                  <div className="flex gap-2">
                    {INVENTORY_ICONS.map(({ name, icon: Icon }) => (
                      <Button
                        key={name}
                        type="button"
                        variant={formData.icon === name ? 'default' : 'outline'}
                        size="icon"
                        onClick={() => setFormData({ ...formData, icon: name })}
                        data-testid={`icon-${name.toLowerCase()}`}
                      >
                        <Icon className="h-4 w-4" />
                      </Button>
                    ))}
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={submitting} data-testid="save-inventory-btn">
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Salvataggio...
                      </>
                    ) : (
                      'Salva'
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Inventories Grid */}
        {inventories.length === 0 ? (
          <Card className="border-border/40 border-dashed">
            <CardContent className="py-12 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Package className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Nessun inventario</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Crea il tuo primo inventario per iniziare
              </p>
              <Button onClick={openNewDialog} data-testid="create-first-inventory-btn">
                <Plus className="mr-2 h-4 w-4" />
                Crea Inventario
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {inventories.map((inventory) => {
              const IconComponent = getIconComponent(inventory.icon);
              return (
                <Card
                  key={inventory.id}
                  className="group border-border/40 hover:border-primary/50 transition-all cursor-pointer"
                  onClick={() => navigate(`/inventory/${inventory.id}`)}
                  data-testid={`inventory-card-${inventory.id}`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                        <IconComponent className="h-6 w-6 text-primary" />
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`inventory-menu-${inventory.id}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditDialog(inventory);
                            }}
                            data-testid={`edit-inventory-${inventory.id}`}
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Modifica
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteInventory(inventory);
                            }}
                            data-testid={`delete-inventory-${inventory.id}`}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Elimina
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <CardTitle className="text-xl mt-4">{inventory.name}</CardTitle>
                    {inventory.description && (
                      <CardDescription className="line-clamp-2">
                        {inventory.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Boxes className="h-4 w-4" />
                        <span>{inventory.total_items} oggetti</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Euro className="h-4 w-4" />
                        <span className="font-mono">{inventory.total_value.toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteInventory} onOpenChange={() => setDeleteInventory(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Elimina Inventario</AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler eliminare "{deleteInventory?.name}"? Questa azione eliminerà
              anche tutte le categorie e gli oggetti al suo interno. L'azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete">Annulla</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="confirm-delete">
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
