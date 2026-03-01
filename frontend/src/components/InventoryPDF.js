import { Document, Page, Text, View, StyleSheet, Image, PDFDownloadLink } from '@react-pdf/renderer';
import { Button } from './ui/button';
import { FileDown, Loader2 } from 'lucide-react';

// PDF Styles
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 11,
    fontFamily: 'Helvetica',
  },
  header: {
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#4F46E5',
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Helvetica-Bold',
    color: '#18181B',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#71717A',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F4F4F5',
    padding: 12,
    borderRadius: 8,
  },
  statValue: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: '#18181B',
  },
  statLabel: {
    fontSize: 9,
    color: '#71717A',
    marginTop: 2,
  },
  categorySection: {
    marginBottom: 16,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: '#F4F4F5',
    padding: 8,
    borderRadius: 4,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
  },
  itemsTable: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#E4E4E7',
    padding: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: 'row',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E4E4E7',
  },
  tableRowAlt: {
    backgroundColor: '#FAFAFA',
  },
  colName: {
    flex: 2,
  },
  colQty: {
    width: 50,
    textAlign: 'center',
  },
  colPrice: {
    width: 70,
    textAlign: 'right',
  },
  colTotal: {
    width: 80,
    textAlign: 'right',
  },
  headerText: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    color: '#52525B',
  },
  cellText: {
    fontSize: 10,
  },
  cellTextBold: {
    fontFamily: 'Helvetica-Bold',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E4E4E7',
    paddingTop: 10,
    fontSize: 9,
    color: '#71717A',
  },
  noItems: {
    padding: 20,
    textAlign: 'center',
    color: '#71717A',
    fontStyle: 'italic',
  },
  itemImage: {
    width: 30,
    height: 30,
    borderRadius: 4,
    marginRight: 8,
    objectFit: 'cover',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

// PDF Document Component
const InventoryDocument = ({ inventory, categories, items }) => {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalValue = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const date = new Date().toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Group items by category
  const itemsByCategory = categories.map(cat => ({
    ...cat,
    items: items.filter(item => item.category_id === cat.id)
  }));

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{inventory.name}</Text>
          <Text style={styles.subtitle}>
            {inventory.description || 'Inventario personale'} • Generato il {date}
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{categories.length}</Text>
            <Text style={styles.statLabel}>CATEGORIE</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{totalItems}</Text>
            <Text style={styles.statLabel}>OGGETTI TOTALI</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>€{totalValue.toFixed(2)}</Text>
            <Text style={styles.statLabel}>VALORE TOTALE</Text>
          </View>
        </View>

        {/* Categories and Items */}
        {itemsByCategory.map((category, catIndex) => (
          <View key={category.id} style={styles.categorySection} wrap={false}>
            <View style={styles.categoryHeader}>
              <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
              <Text style={styles.categoryName}>
                {category.name} ({category.items.length})
              </Text>
            </View>

            {category.items.length > 0 ? (
              <View style={styles.itemsTable}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.headerText, styles.colName]}>Nome</Text>
                  <Text style={[styles.headerText, styles.colQty]}>Qtà</Text>
                  <Text style={[styles.headerText, styles.colPrice]}>Prezzo</Text>
                  <Text style={[styles.headerText, styles.colTotal]}>Totale</Text>
                </View>
                {category.items.map((item, index) => (
                  <View 
                    key={item.id} 
                    style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
                  >
                    <View style={[styles.colName, styles.itemRow]}>
                      <Text style={styles.cellText}>{item.name}</Text>
                    </View>
                    <Text style={[styles.cellText, styles.colQty]}>{item.quantity}</Text>
                    <Text style={[styles.cellText, styles.colPrice]}>€{item.price.toFixed(2)}</Text>
                    <Text style={[styles.cellText, styles.cellTextBold, styles.colTotal]}>
                      €{(item.price * item.quantity).toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.noItems}>Nessun oggetto in questa categoria</Text>
            )}
          </View>
        ))}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>Inventario App</Text>
          <Text render={({ pageNumber, totalPages }) => `Pagina ${pageNumber} di ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};

// Export Button Component
export default function InventoryPDFButton({ inventory, categories, items }) {
  const fileName = `${inventory.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`;

  return (
    <PDFDownloadLink
      document={<InventoryDocument inventory={inventory} categories={categories} items={items} />}
      fileName={fileName}
    >
      {({ blob, url, loading, error }) => (
        <Button 
          variant="outline" 
          size="sm" 
          disabled={loading}
          data-testid="export-pdf-btn"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generazione...
            </>
          ) : (
            <>
              <FileDown className="mr-2 h-4 w-4" />
              Esporta PDF
            </>
          )}
        </Button>
      )}
    </PDFDownloadLink>
  );
}
