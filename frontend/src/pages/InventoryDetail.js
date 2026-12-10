import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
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
  ArrowLeft,
  Plus,
  Sun,
  Moon,
  MoreVertical,
  Pencil,
  Trash2,
  Camera,
  Upload,
  Image as ImageIcon,
  X,
  Loader2,
  Tags,
  Euro,
  Package,
  Filter,
  ScanBarcode,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/lib/utils';
import { compressAndConvertToBase64 } from '../utils/imageCompression';
import BarcodeScanner from '../components/BarcodeScanner';
import InventoryPDFButton from '../components/InventoryPDF';
import SearchBar from '../components/SearchBar';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CATEGORY_COLORS = [
  '#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1',
];

export default function InventoryDetail() {
  const { id: inventoryId } = useParams();
  const navigate = useNavigate();
  const { getAuthHeader } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const [inventory, setInventory] = useState(null);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Category Dialog
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', color: '#4F46E5' });
  const [categorySubmitting, setCategorySubmitting] = useState(false);
  const [deleteCategory, setDeleteCategory] = useState(null);

  // Item Dialog
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    name: '',
    category_id: '',
    description: '',
    quantity: 1,
    price: 0,
    notes: '',
    photo: null,
  });
  const [itemSubmitting, setItemSubmitting] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [photoLoading, setPhotoLoading] = useState(false);

  // Item Detail Dialog
  const [viewItem, setViewItem] = useState(null);

  // Barcode Scanner
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, [inventoryId]);

  const fetchData = async () => {
    try {
      const [inventoryRes, categoriesRes, itemsRes] = await Promise.all([
        axios.get(`${API}/inventories/${inventoryId}`, getAuthHeader()),
        axios.get(`${API}/inventories/${inventoryId}/categories`, getAuthHeader()),
        axios.get(`${API}/inventories/${inventoryId}/items`, getAuthHeader()),
      ]);
      setInventory(inventoryRes.data);
      setCategories(categoriesRes.data);
      setItems(itemsRes.data);
    } catch (error) {
      toast.error('Errore nel caricamento');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  // Category handlers
  const openNewCategoryDialog = () => {
    setEditingCategory(null);
    setCategoryForm({ name: '', color: '#4F46E5' });
    setCategoryDialogOpen(true);
  };

  const openEditCategoryDialog = (category) => {
    setEditingCategory(category);
    setCategoryForm({ name: category.name, color: category.color });
    setCategoryDialogOpen(true);
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setCategorySubmitting(true);
    try {
      if (editingCategory) {
        await axios.put(
          `${API}/inventories/${inventoryId}/categories/${editingCategory.id}`,
          categoryForm,
          getAuthHeader()
        );
        toast.success('Categoria aggiornata!');
      } else {
        await axios.post(
          `${API}/inventories/${inventoryId}/categories`,
          categoryForm,
          getAuthHeader()
        );
        toast.success('Categoria creata!');
      }
      setCategoryDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Errore'));
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteCategory) return;
    try {
      await axios.delete(
        `${API}/inventories/${inventoryId}/categories/${deleteCategory.id}`,
        getAuthHeader()
      );
      toast.success('Categoria eliminata!');
      setDeleteCategory(null);
      if (selectedCategory === deleteCategory.id) {
        setSelectedCategory('all');
      }
      fetchData();
    } catch (error) {
      toast.error('Errore durante l\'eliminazione');
    }
  };

  // Item handlers
  const openNewItemDialog = (barcode = null) => {
    setEditingItem(null);
    setItemForm({
      name: barcode ? `Prodotto ${barcode}` : '',
      category_id: categories.length > 0 ? categories[0].id : '',
      description: barcode ? `Barcode: ${barcode}` : '',
      quantity: 1,
      price: 0,
      notes: '',
      photo: null,
    });
    setItemDialogOpen(true);
  };

  const openEditItemDialog = (item) => {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      category_id: item.category_id,
      description: item.description,
      quantity: item.quantity,
      price: item.price,
      notes: item.notes,
      photo: item.photo,
    });
    setItemDialogOpen(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoLoading(true);
      try {
        const compressedBase64 = await compressAndConvertToBase64(file);
        setItemForm({ ...itemForm, photo: compressedBase64 });
        toast.success('Immagine compressa e caricata!');
      } catch (error) {
        toast.error('Errore nel caricamento dell\'immagine');
      } finally {
        setPhotoLoading(false);
      }
    }
  };

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    if (!itemForm.category_id) {
      toast.error('Seleziona una categoria');
      return;
    }
    setItemSubmitting(true);
    try {
      if (editingItem) {
        await axios.put(
          `${API}/inventories/${inventoryId}/items/${editingItem.id}`,
          itemForm,
          getAuthHeader()
        );
        toast.success('Oggetto aggiornato!');
      } else {
        await axios.post(
          `${API}/inventories/${inventoryId}/items`,
          itemForm,
          getAuthHeader()
        );
        toast.success('Oggetto aggiunto!');
      }
      setItemDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Errore'));
    } finally {
      setItemSubmitting(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!deleteItem) return;
    try {
      await axios.delete(
        `${API}/inventories/${inventoryId}/items/${deleteItem.id}`,
        getAuthHeader()
      );
      toast.success('Oggetto eliminato!');
      setDeleteItem(null);
      setViewItem(null);
      fetchData();
    } catch (error) {
      toast.error('Errore durante l\'eliminazione');
    }
  };

  const handleBarcodeScan = (barcode) => {
    toast.success(`Barcode scansionato: ${barcode}`);
    openNewItemDialog(barcode);
  };

  const handleSearchItemClick = (item) => {
    setViewItem(item);
  };

  const filteredItems = selectedCategory === 'all'
    ? items
    : items.filter(item => item.category_id === selectedCategory);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')} data-testid="back-btn">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-lg font-bold tracking-tight">{inventory?.name}</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {inventory?.description || 'Nessuna descrizione'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {inventory && categories.length > 0 && (
              <InventoryPDFButton 
                inventory={inventory} 
                categories={categories} 
                items={items} 
              />
            )}
            <Button variant="ghost" size="icon" onClick={toggleTheme} data-testid="theme-toggle">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* Search Bar */}
        {items.length > 0 && (
          <div className="mb-6">
            <SearchBar 
              items={items} 
              categories={categories} 
              onItemClick={handleSearchItemClick}
              placeholder="Cerca oggetti per nome, descrizione o note..."
            />
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className="border-border/40">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Tags className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xl font-bold">{categories.length}</p>
                <p className="text-xs text-muted-foreground">Categorie</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/40">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Package className="h-4 w-4 text-amber-500" />
              </div>
              <div>
                <p className="text-xl font-bold">{inventory?.total_items || 0}</p>
                <p className="text-xs text-muted-foreground">Oggetti</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/40">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <Euro className="h-4 w-4 text-emerald-500" />
              </div>
              <div>
                <p className="text-xl font-bold font-mono">{(inventory?.total_value || 0).toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">Valore</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Categories Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Categorie</h2>
            <Button variant="outline" size="sm" onClick={openNewCategoryDialog} data-testid="new-category-btn">
              <Plus className="mr-1 h-4 w-4" />
              Nuova
            </Button>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
              data-testid="filter-all"
            >
              <Filter className="mr-1 h-3 w-3" />
              Tutti ({items.length})
            </Button>
            {categories.map((cat) => (
              <div key={cat.id} className="relative group">
                <Button
                  variant={selectedCategory === cat.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.id)}
                  className="pr-8"
                  data-testid={`filter-category-${cat.id}`}
                >
                  <div
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: cat.color }}
                  />
                  {cat.name} ({cat.item_count})
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      data-testid={`category-menu-${cat.id}`}
                    >
                      <MoreVertical className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => openEditCategoryDialog(cat)} data-testid={`edit-category-${cat.id}`}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Modifica
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => setDeleteCategory(cat)}
                      data-testid={`delete-category-${cat.id}`}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Elimina
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        </div>

        {/* Items Grid */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">
              Oggetti {selectedCategory !== 'all' && `(${filteredItems.length})`}
            </h2>
            {categories.length > 0 && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setScannerOpen(true)}
                  data-testid="barcode-scan-btn"
                >
                  <ScanBarcode className="mr-1 h-4 w-4" />
                  Scansiona
                </Button>
              </div>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <Card className="border-border/40 border-dashed">
              <CardContent className="py-12 text-center">
                <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Package className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Nessun oggetto</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  {categories.length === 0
                    ? 'Crea prima una categoria per aggiungere oggetti'
                    : 'Aggiungi il primo oggetto a questo inventario'}
                </p>
                {categories.length > 0 && (
                  <div className="flex gap-2 justify-center">
                    <Button onClick={() => openNewItemDialog()} data-testid="add-first-item-btn">
                      <Plus className="mr-2 h-4 w-4" />
                      Aggiungi Oggetto
                    </Button>
                    <Button variant="outline" onClick={() => setScannerOpen(true)} data-testid="scan-first-item-btn">
                      <ScanBarcode className="mr-2 h-4 w-4" />
                      Scansiona Barcode
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredItems.map((item) => {
                const category = categories.find(c => c.id === item.category_id);
                return (
                  <Card
                    key={item.id}
                    className="group border-border/40 hover:border-primary/50 transition-all cursor-pointer overflow-hidden"
                    onClick={() => setViewItem(item)}
                    data-testid={`item-card-${item.id}`}
                  >
                    <div className="aspect-square bg-muted relative overflow-hidden">
                      {item.photo ? (
                        <img
                          src={item.photo}
                          alt={item.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="h-12 w-12 text-muted-foreground/50" />
                        </div>
                      )}
                      {category && (
                        <Badge
                          className="absolute top-2 right-2"
                          style={{ backgroundColor: category.color }}
                        >
                          {category.name}
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold truncate">{item.name}</h3>
                      <div className="flex items-center justify-between mt-2 text-sm text-muted-foreground">
                        <span>Qtà: {item.quantity}</span>
                        <span className="font-mono font-medium text-foreground">
                          €{item.price.toFixed(2)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Floating Action Button */}
      {categories.length > 0 && (
        <Button
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-xl shadow-primary/30 md:hidden"
          onClick={() => openNewItemDialog()}
          data-testid="fab-add-item"
        >
          <Plus className="h-6 w-6" />
        </Button>
      )}

      {/* Desktop Add Button */}
      {categories.length > 0 && (
        <div className="hidden md:block fixed bottom-8 right-8">
          <Button
            onClick={() => openNewItemDialog()}
            className="shadow-xl shadow-primary/30"
            data-testid="desktop-add-item-btn"
          >
            <Plus className="mr-2 h-4 w-4" />
            Aggiungi Oggetto
          </Button>
        </div>
      )}

      {/* Barcode Scanner */}
      <BarcodeScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScan}
      />

      {/* Category Dialog */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? 'Modifica Categoria' : 'Nuova Categoria'}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? 'Modifica le informazioni della categoria'
                : 'Crea una nuova categoria per organizzare i tuoi oggetti'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCategorySubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="catName">Nome</Label>
              <Input
                id="catName"
                placeholder="Es. Elettronica, Mobili..."
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                required
                data-testid="category-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Colore</Label>
              <div className="flex gap-2 flex-wrap">
                {CATEGORY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full transition-all ${
                      categoryForm.color === color ? 'ring-2 ring-offset-2 ring-primary' : ''
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setCategoryForm({ ...categoryForm, color })}
                    data-testid={`color-${color.replace('#', '')}`}
                  />
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={categorySubmitting} data-testid="save-category-btn">
                {categorySubmitting ? (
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

      {/* Item Dialog */}
      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? 'Modifica Oggetto' : 'Nuovo Oggetto'}
            </DialogTitle>
            <DialogDescription>
              Inserisci le informazioni dell'oggetto
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleItemSubmit} className="space-y-4">
            {/* Photo Upload */}
            <div className="space-y-2">
              <Label>Foto</Label>
              <div className="flex gap-2">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  ref={cameraInputRef}
                  onChange={handleFileUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={photoLoading}
                  data-testid="camera-btn"
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Fotocamera
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photoLoading}
                  data-testid="upload-btn"
                >
                  {photoLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  Carica
                </Button>
              </div>
              {itemForm.photo && (
                <div className="relative w-32 h-32 mt-2">
                  <img
                    src={itemForm.photo}
                    alt="Preview"
                    className="w-full h-full object-cover rounded-lg"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6"
                    onClick={() => setItemForm({ ...itemForm, photo: null })}
                    data-testid="remove-photo-btn"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
              {photoLoading && (
                <p className="text-xs text-muted-foreground">Compressione immagine in corso...</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="itemName">Nome *</Label>
              <Input
                id="itemName"
                placeholder="Nome dell'oggetto"
                value={itemForm.name}
                onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                required
                data-testid="item-name-input"
              />
            </div>

            <div className="space-y-2">
              <Label>Categoria *</Label>
              <Select
                value={itemForm.category_id}
                onValueChange={(value) => setItemForm({ ...itemForm, category_id: value })}
              >
                <SelectTrigger data-testid="item-category-select">
                  <SelectValue placeholder="Seleziona categoria" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantità</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={itemForm.quantity}
                  onChange={(e) => setItemForm({ ...itemForm, quantity: parseInt(e.target.value) || 1 })}
                  data-testid="item-quantity-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Prezzo (€)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={itemForm.price}
                  onChange={(e) => setItemForm({ ...itemForm, price: parseFloat(e.target.value) || 0 })}
                  data-testid="item-price-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrizione</Label>
              <Textarea
                id="description"
                placeholder="Descrizione dell'oggetto"
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                rows={2}
                data-testid="item-description-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Note</Label>
              <Textarea
                id="notes"
                placeholder="Note aggiuntive..."
                value={itemForm.notes}
                onChange={(e) => setItemForm({ ...itemForm, notes: e.target.value })}
                rows={2}
                data-testid="item-notes-input"
              />
            </div>

            <DialogFooter>
              <Button type="submit" disabled={itemSubmitting} data-testid="save-item-btn">
                {itemSubmitting ? (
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

      {/* View Item Dialog */}
      <Dialog open={!!viewItem} onOpenChange={() => setViewItem(null)}>
        <DialogContent className="max-w-lg">
          {viewItem && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-xl">{viewItem.name}</DialogTitle>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setViewItem(null);
                        openEditItemDialog(viewItem);
                      }}
                      data-testid="edit-item-btn"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteItem(viewItem)}
                      className="text-destructive hover:text-destructive"
                      data-testid="delete-item-btn"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </DialogHeader>
              <div className="space-y-4">
                {viewItem.photo && (
                  <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
                    <img
                      src={viewItem.photo}
                      alt={viewItem.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Categoria</p>
                    <Badge style={{ backgroundColor: categories.find(c => c.id === viewItem.category_id)?.color }}>
                      {viewItem.category_name}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Quantità</p>
                    <p className="font-semibold">{viewItem.quantity}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Prezzo</p>
                    <p className="text-2xl font-bold font-mono">€{viewItem.price.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Valore Totale</p>
                    <p className="text-xl font-semibold font-mono">
                      €{(viewItem.price * viewItem.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
                {viewItem.description && (
                  <div>
                    <p className="text-sm text-muted-foreground">Descrizione</p>
                    <p className="text-sm">{viewItem.description}</p>
                  </div>
                )}
                {viewItem.notes && (
                  <div>
                    <p className="text-sm text-muted-foreground">Note</p>
                    <p className="text-sm">{viewItem.notes}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-muted-foreground">Data inserimento</p>
                  <p className="text-sm">
                    {new Date(viewItem.created_at).toLocaleDateString('it-IT', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation */}
      <AlertDialog open={!!deleteCategory} onOpenChange={() => setDeleteCategory(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Elimina Categoria</AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler eliminare "{deleteCategory?.name}"? Tutti gli oggetti in
              questa categoria verranno eliminati. L'azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-category">Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCategory}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-delete-category"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Item Confirmation */}
      <AlertDialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Elimina Oggetto</AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler eliminare "{deleteItem?.name}"? L'azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-item">Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteItem}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-delete-item"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
