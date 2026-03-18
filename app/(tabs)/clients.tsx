import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Modal } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { Ionicons } from '@expo/vector-icons';

export default function ClientsScreen() {
  const clients = useStore((state) => state.clients);
  const addClient = useStore((state) => state.actions.addClient);
  const [isModalVisible, setModalVisible] = useState(false);
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const handleAdd = () => {
    if (name) {
      addClient({ name, phone, notes });
      setModalVisible(false);
      setName('');
      setPhone('');
      setNotes('');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>הלקוחות שלי</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Ionicons name="person-add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={clients}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.clientCard}>
            <Text style={styles.clientName}>{item.name}</Text>
            {item.phone ? <Text style={styles.clientInfo}>📞 {item.phone}</Text> : null}
            {item.notes ? <Text style={styles.clientNotes}>📝 {item.notes}</Text> : null}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>עדיין אין לקוחות שמורות במערכת.</Text>}
      />

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>הוספת לקוחה</Text>
            
            <TextInput 
              style={styles.input} 
              value={name} 
              onChangeText={setName} 
              placeholder="שם (חובה)" 
              textAlign="right"
            />
            <TextInput 
              style={styles.input} 
              value={phone} 
              onChangeText={setPhone} 
              placeholder="מספר טלפון" 
              keyboardType="phone-pad"
              textAlign="right"
            />
            <TextInput 
              style={[styles.input, { height: 80 }]} 
              value={notes} 
              onChangeText={setNotes} 
              placeholder="הערות (למשל: אוהבת ורוד בהיר, אלרגית ל...)" 
              multiline
              textAlign="right"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.btnText}>ביטול</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd}>
                <Text style={styles.btnText}>שמירה</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9', padding: 15 },
  header: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold' },
  addButton: { backgroundColor: '#FF69B4', width: 45, height: 45, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  clientCard: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 10, elevation: 1 },
  clientName: { fontSize: 18, fontWeight: 'bold', textAlign: 'right' },
  clientInfo: { fontSize: 14, color: '#555', marginTop: 5, textAlign: 'right' },
  clientNotes: { fontSize: 14, color: '#888', marginTop: 5, textAlign: 'right', fontStyle: 'italic' },
  emptyText: { textAlign: 'center', color: '#888', marginTop: 30, fontSize: 16 },
  
  modalContainer: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', margin: 20, padding: 20, borderRadius: 15 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 15, textAlign: 'right' },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  cancelBtn: { backgroundColor: '#999', padding: 12, borderRadius: 8, flex: 1, marginRight: 5, alignItems: 'center' },
  saveBtn: { backgroundColor: '#FF69B4', padding: 12, borderRadius: 8, flex: 1, marginLeft: 5, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' }
});