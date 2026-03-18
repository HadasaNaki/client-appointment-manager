const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'app', '(tabs)', 'index.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add new state for the tabs
content = content.replace(
  "const [time, setTime] = useState('');",
  `const [time, setTime] = useState('');
  const [clientTab, setClientTab] = useState<'existing' | 'new'>('existing');
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const addClient = useStore((state) => state.actions.addClient);`
);

// 2. Update handleSaveAppointment
const oldHandleSave = `  const handleSaveAppointment = () => {
    if (selectedClient && time) {
      if (editingAppId) {
        updateAppointment(editingAppId, {
          clientId: selectedClient,
          date: selectedDate,
          time,
        });
      } else {
        addAppointment({
          clientId: selectedClient,
          date: selectedDate,
          time,
          durationMinutes: 120,
          status: 'PENDING'
        });
      }
      closeModal();
    }
  };`;

const newHandleSave = `  const handleSaveAppointment = () => {
    let finalClientId = selectedClient;

    if (clientTab === 'new' && newClientName) {
      finalClientId = Date.now().toString();
      addClient({ id: finalClientId, name: newClientName, phone: newClientPhone });
    }

    if (finalClientId && time) {
      if (editingAppId) {
        updateAppointment(editingAppId, {
          clientId: finalClientId,
          date: selectedDate,
          time,
        });
      } else {
        addAppointment({
          clientId: finalClientId,
          date: selectedDate,
          time,
          durationMinutes: 120,
          status: 'PENDING'
        });
      }
      closeModal();
    } else {
      Alert.alert("שגיאה", "אנא מלאי את כל השדות");
    }
  };`;

content = content.replace(oldHandleSave, newHandleSave);

// 3. Update openAddModal
const oldOpenAddModal = `  const openAddModal = () => {
    setEditingAppId(null);
    setSelectedClient('');
    setTime('');
    setModalVisible(true);
  };`;

const newOpenAddModal = `  const openAddModal = () => {
    setEditingAppId(null);
    setSelectedClient('');
    setTime('');
    setClientTab('existing');
    setNewClientName('');
    setNewClientPhone('');
    setModalVisible(true);
  };`;

content = content.replace(oldOpenAddModal, newOpenAddModal);

// 4. Update closeModal
const oldCloseModal = `  const closeModal = () => {
    setModalVisible(false);
    setEditingAppId(null);
    setSelectedClient('');
    setTime('');
  };`;

const newCloseModal = `  const closeModal = () => {
    setModalVisible(false);
    setEditingAppId(null);
    setSelectedClient('');
    setTime('');
    setClientTab('existing');
    setNewClientName('');
    setNewClientPhone('');
  };`;

content = content.replace(oldCloseModal, newCloseModal);

// 5. Replace the Modal definition
// Since regex with multiple lines can be tricky with .replace using strings is safer, but regex is flexible. 
// Let's find exactly the first Modal which is the Add Appointment modal.
const modalStartIndex = content.indexOf('<Modal visible={isModalVisible} animationType="slide" transparent>');
// Find the end by looking for '{/* Payment Modal */}' or the second modal
const paymentModalIndex = content.indexOf('{/* Payment Modal */}');
if (modalStartIndex !== -1 && paymentModalIndex !== -1) {
  const originalModalPart = content.slice(modalStartIndex, paymentModalIndex);
  
  const newModalPart = `<Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingAppId ? 'עריכת תור' : 'קביעת תור חדש'}</Text>
            
            <View style={styles.tabContainer}>
              <TouchableOpacity 
                style={[styles.tabBtn, clientTab === 'existing' && styles.activeTab]}
                onPress={() => setClientTab('existing')}
              >
                <Text style={[styles.tabText, clientTab === 'existing' && styles.activeTabText]}>לקוחה קיימת</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.tabBtn, clientTab === 'new' && styles.activeTab]}
                onPress={() => setClientTab('new')}
              >
                <Text style={[styles.tabText, clientTab === 'new' && styles.activeTabText]}>לקוחה חדשה</Text>
              </TouchableOpacity>
            </View>

            {clientTab === 'existing' ? (
              <>
                <Text style={[styles.label, {marginTop: 15}]}>בחרי לקוחה:</Text>
                <View style={[styles.pickerContainer, {marginBottom: 15}]}>
                  <Picker
                    selectedValue={selectedClient}
                    onValueChange={(itemValue) => setSelectedClient(itemValue)}
                    style={styles.picker}
                  >
                    <Picker.Item label="בחרי..." value="" />
                    {clients.map(client => (
                      <Picker.Item key={client.id} label={client.name} value={client.id} />
                    ))}
                  </Picker>
                </View>
              </>
            ) : (
               <>
                <Text style={[styles.label, {marginTop: 15}]}>שם לקוחה חדשה:</Text>
                <TextInput
                  style={styles.input}
                  value={newClientName}
                  onChangeText={setNewClientName}
                  placeholder="הכניסי שם..."
                />
                <Text style={styles.label}>טלפון:</Text>
                <TextInput
                  style={styles.input}
                  value={newClientPhone}
                  onChangeText={setNewClientPhone}
                  placeholder="הכניסי טלפון..."
                  keyboardType="phone-pad"
                />
               </>
            )}

            <Text style={styles.label}>שעה:</Text>
            <TextInput 
              style={styles.input} 
              value={time} 
              onChangeText={setTime} 
              placeholder="למשל 10:00"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeModal}>
                <Text style={styles.btnText}>ביטול</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[
                  styles.saveBtn, 
                  ((clientTab === 'existing' && !selectedClient) || (clientTab === 'new' && !newClientName) || !time) && {backgroundColor: '#ccc'}
                ]} 
                onPress={handleSaveAppointment} 
                disabled={(clientTab === 'existing' && !selectedClient) || (clientTab === 'new' && !newClientName) || !time}
              >
                <Text style={styles.btnText}>שמירה</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      `;

  content = content.replace(originalModalPart, newModalPart);
} else {
  console.log("Could not find modal positions.");
}

// 6. Update stylesheet
const oldStyleEnd = `btnText: { color: '#fff', fontWeight: 'bold' }\n});`;
const newStyleEnd = `btnText: { color: '#fff', fontWeight: 'bold' },
  tabContainer: { flexDirection: 'row-reverse', backgroundColor: '#eee', borderRadius: 8, padding: 3, marginTop: 10 },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  activeTab: { backgroundColor: '#fff', elevation: 2, shadowColor: '#000', shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.1, shadowRadius: 1 },
  tabText: { fontSize: 14, color: '#666' },
  activeTabText: { color: '#FF69B4', fontWeight: 'bold' }
});`;

content = content.replace(oldStyleEnd, newStyleEnd);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated index.tsx to include the dual tab system!');
