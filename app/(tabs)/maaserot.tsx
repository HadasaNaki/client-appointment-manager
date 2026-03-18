import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, Alert } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';

export default function MaaserotScreen() {
  const { accumulatedMaaserIncome, accumulatedMaaserExpenses } = useStore((state) => ({
    accumulatedMaaserIncome: state.accumulatedMaaserIncome,
    accumulatedMaaserExpenses: state.accumulatedMaaserExpenses,
  }));
  const addExpense = useStore((state) => state.actions.addExpense);
  const clearMaaser = useStore((state) => state.actions.clearMaaser);

  const [isExpenseModalVisible, setExpenseModalVisible] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState('');

  const profit = Math.max(0, accumulatedMaaserIncome - accumulatedMaaserExpenses);
  const maaserToPay = profit * 0.1;

  const handleAddExpense = () => {
    const amount = parseFloat(expenseAmount);
    if (!isNaN(amount) && amount > 0) {
      addExpense(amount);
      setExpenseAmount('');
      setExpenseModalVisible(false);
    }
  };

  const handleClear = () => {
    Alert.alert(
      "אישור הפרשה",
      "האם את בטוחה שהפרשת את המעשר ואת רוצה לאפס את המחשבון?",
      [
        { text: "עדיין לא", style: "cancel" },
        { text: "כן, לאפס", onPress: () => clearMaaser() }
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <FontAwesome5 name="coins" size={40} color="#FFD700" />
        <Text style={styles.mainTitle}>מחשבון מעשרות</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>הכנסות (מלקוחות)</Text>
        <Text style={styles.cardValue}>{accumulatedMaaserIncome.toFixed(2)} ₪</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>הוצאות עסק (לקים, ציוד)</Text>
        <Text style={[styles.cardValue, { color: '#ff4444' }]}>- {accumulatedMaaserExpenses.toFixed(2)} ₪</Text>
        <TouchableOpacity style={styles.addExpenseBtn} onPress={() => setExpenseModalVisible(true)}>
          <Text style={styles.addExpenseText}>+ הוספת הוצאה</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, styles.profitCard]}>
        <Text style={styles.cardTitle}>רווח נקי לחישוב</Text>
        <Text style={[styles.cardValue, { color: '#4CAF50' }]}>{profit.toFixed(2)} ₪</Text>
      </View>

      <View style={styles.maaserContainer}>
        <Text style={styles.maaserText}>מעשר להפרשה (10%):</Text>
        <Text style={styles.maaserAmount}>{maaserToPay.toFixed(2)} ₪</Text>
      </View>

      <TouchableOpacity 
        style={[styles.clearBtn, maaserToPay <= 0 && { backgroundColor: '#ccc' }]} 
        onPress={handleClear}
        disabled={maaserToPay <= 0}
      >
        <Text style={styles.clearBtnText}>הפרשתי! אפס חישוב</Text>
      </TouchableOpacity>

      <Modal visible={isExpenseModalVisible} animationType="fade" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>הוספת הוצאה</Text>
            <TextInput 
              style={styles.input}
              value={expenseAmount}
              onChangeText={setExpenseAmount}
              keyboardType="numeric"
              placeholder="סכום ההוצאה ב-₪"
              textAlign="right"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setExpenseModalVisible(false)}>
                <Text style={styles.btnText}>ביטול</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddExpense}>
                <Text style={styles.btnText}>הוסף</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9', padding: 20 },
  header: { alignItems: 'center', marginBottom: 30, marginTop: 10 },
  mainTitle: { fontSize: 28, fontWeight: 'bold', marginTop: 10, color: '#333' },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 15, elevation: 2 },
  profitCard: { backgroundColor: '#e8f5e9', borderWidth: 1, borderColor: '#4CAF50' },
  cardTitle: { fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 5 },
  cardValue: { fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  addExpenseBtn: { marginTop: 10, alignSelf: 'center', backgroundColor: '#ffebee', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 20 },
  addExpenseText: { color: '#ff4444', fontWeight: 'bold' },
  maaserContainer: { backgroundColor: '#FF69B4', padding: 25, borderRadius: 15, marginTop: 20, alignItems: 'center', elevation: 5 },
  maaserText: { color: '#fff', fontSize: 18, marginBottom: 10 },
  maaserAmount: { color: '#fff', fontSize: 36, fontWeight: 'bold' },
  clearBtn: { backgroundColor: '#2196F3', padding: 15, borderRadius: 10, marginTop: 20, alignItems: 'center' },
  clearBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  modalContainer: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', margin: 20, padding: 20, borderRadius: 15 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 15, textAlign: 'right', fontSize: 18 },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  cancelBtn: { backgroundColor: '#999', padding: 12, borderRadius: 8, flex: 1, marginRight: 5, alignItems: 'center' },
  saveBtn: { backgroundColor: '#ff4444', padding: 12, borderRadius: 8, flex: 1, marginLeft: 5, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' }
});