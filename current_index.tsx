import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, FlatList, Alert } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { Picker } from '@react-native-picker/picker';
import { useStore } from '../../src/store/useStore';
import { Ionicons } from '@expo/vector-icons';

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Modal states for adding/editing appointment
  const [isModalVisible, setModalVisible] = useState(false);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [selectedClient, setSelectedClient] = useState('');
  const [time, setTime] = useState('');

  // Modal states for payment
  const [isPaymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentAppId, setPaymentAppId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('150'); // Default suggestion

  const appointments = useStore((state) => state.appointments);
  const clients = useStore((state) => state.clients);
  
  const addAppointment = useStore((state) => state.actions.addAppointment);
  const updateAppointment = useStore((state) => state.actions.updateAppointment); // We'll add this to store
  const deleteAppointment = useStore((state) => state.actions.deleteAppointment); // We'll add this to store
  const completeAppointment = useStore((state) => state.actions.completeAppointment);

  const dailyAppointments = appointments.filter(app => app.date === selectedDate);


  const handleSaveAppointment = () => {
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
  };

  const openAddModal = () => {
    setEditingAppId(null);
    setSelectedClient('');
    setTime('');
    setModalVisible(true);
  };

  const openEditModal = (app: any) => {
    setEditingAppId(app.id);
    setSelectedClient(app.clientId);
    setTime(app.time);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingAppId(null);
    setSelectedClient('');
    setTime('');
  };

  const handleDelete = (appId: string) => {
    Alert.alert("מחיקת תור", "האם את בטוחה שאת רוצה למחוק את התור הזה?", [
      { text: "ביטול", style: "cancel" },
      { text: "מחק", style: "destructive", onPress: () => deleteAppointment(appId) }
    ]);
  };

  const openPaymentModal = (appId: string) => {
    setPaymentAppId(appId);
    setPaymentAmount('150');
    setPaymentModalVisible(true);
  };

  const handleComplete = () => {
    const amount = parseFloat(paymentAmount);
    if (!isNaN(amount) && paymentAppId) {
      completeAppointment(paymentAppId, amount);
      setPaymentModalVisible(false);
      setPaymentAppId(null);
    } else {
      Alert.alert("שגיאה", "אנא הכניסי סכום תקין");
    }
  };

  const markedDates = appointments.reduce((acc, app) => {
    acc[app.date] = { marked: true, dotColor: '#FF69B4' };
    return acc;
  }, {} as any);

  markedDates[selectedDate] = { ...markedDates[selectedDate], selected: true, selectedColor: '#FF69B4' };

  return (
    <View style={styles.container}>
      <Calendar
        onDayPress={(day: any) => setSelectedDate(day.dateString)}
        markedDates={markedDates}
        theme={{
          todayTextColor: '#2d4150',
          arrowColor: '#FF69B4',
        }}
      />

      <View style={styles.headerRow}>
        <Text style={styles.title}>תורים ל-{selectedDate}</Text>
        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={dailyAppointments}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={[styles.appointmentCard, item.status === 'DONE' && styles.doneCard]}>
            <View>
              <Text style={styles.appTime}>{item.time}</Text>
              <Text style={styles.appName}>{clients.find(c => c.id === item.clientId)?.name || item.clientId}</Text>
            </View>
            
            <View style={styles.actionsRow}>
              {item.status === 'PENDING' ? (
                <>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => openEditModal(item)}>
                    <Ionicons name="pencil" size={20} color="#666" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => handleDelete(item.id)}>
                    <Ionicons name="trash" size={20} color="#ff4444" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.doneBtn} onPress={() => openPaymentModal(item.id)}>
                    <Text style={styles.doneBtnText}>סיום ותשלום</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <Text style={styles.paidText}>שולם ({item.price}₪)</Text>
              )}
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>אין תורים ליום זה</Text>}
      />

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingAppId ? 'עריכת תור' : 'קביעת תור חדש'}</Text>
            
            <Text style={styles.label}>בחרי לקוחה:</Text>
            <View style={styles.pickerContainer}>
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
              <TouchableOpacity style={[styles.saveBtn, !selectedClient && {backgroundColor: '#ccc'}]} onPress={handleSaveAppointment} disabled={!selectedClient}>
                <Text style={styles.btnText}>שמירה</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Payment Modal */}
      <Modal visible={isPaymentModalVisible} animationType="fade" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>סיום טיפול ותשלום</Text>
            
            <Text style={styles.label}>כמה הלקוחה שילמה? (₪)</Text>
            <TextInput 
              style={styles.input} 
              value={paymentAmount} 
              onChangeText={setPaymentAmount} 
              keyboardType="numeric"
              placeholder="הכניסי סכום בכסף..."
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setPaymentModalVisible(false)}>
                <Text style={styles.btnText}>ביטול</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleComplete}>
                <Text style={styles.btnText}>אישור והוספה למעשר</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  headerRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  title: { fontSize: 20, fontWeight: 'bold' },
  addButton: { backgroundColor: '#FF69B4', borderRadius: 20, width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  appointmentCard: { flexDirection: 'row-reverse', justifyContent: 'space-between', backgroundColor: '#fff', padding: 15, marginHorizontal: 15, marginBottom: 10, borderRadius: 10, elevation: 2 },
  doneCard: { backgroundColor: '#e6ffe6' },
  appTime: { fontSize: 18, fontWeight: 'bold' },
  appName: { fontSize: 16, color: '#555' },
  doneBtn: { backgroundColor: '#4CAF50', padding: 10, borderRadius: 8, justifyContent: 'center' },
  doneBtnText: { color: '#fff', fontWeight: 'bold' },
  paidText: { color: '#2e7d32', fontWeight: 'bold', alignSelf: 'center' },
  emptyText: { textAlign: 'center', marginTop: 20, color: '#888' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 5 },
  modalContainer: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', margin: 20, padding: 20, borderRadius: 15 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  label: { fontSize: 16, textAlign: 'right', marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, marginBottom: 15, textAlign: 'right' },
  pickerContainer: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginBottom: 15 },
  picker: { },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  cancelBtn: { backgroundColor: '#999', padding: 12, borderRadius: 8, flex: 1, marginRight: 5, alignItems: 'center' },
  saveBtn: { backgroundColor: '#FF69B4', padding: 12, borderRadius: 8, flex: 1, marginLeft: 5, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' }
});
