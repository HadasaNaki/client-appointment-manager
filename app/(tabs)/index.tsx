import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Calendar } from "react-native-calendars";
import { useStore } from "../../src/store/useStore";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function requestPermissionsAsync() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      console.log("Failed to get push token for push notification!");
    }
  }
}

async function scheduleAppointmentNotification(
  date: string,
  time: string,
  clientName: string,
) {
  try {
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute] = time.split(":").map(Number);

    // Appointment time
    const appointmentDate = new Date(year, month - 1, day, hour, minute);
    // 24 hours before
    const notificationDate = new Date(
      appointmentDate.getTime() - 24 * 60 * 60 * 1000,
    );

    // Only schedule if it's in the future
    if (notificationDate > new Date()) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: "תזכורת תור מחר! 💅",
          body: `יש לך תור מחר בשעה ${time} עם ${clientName}`,
          sound: true,
        },
        trigger: notificationDate as any,
      });
      return id;
    }
  } catch (e) {
    console.log(e);
  }
  return null;
}

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  useEffect(() => {
    requestPermissionsAsync();
  }, []);

  // Modal states for adding/editing appointment
  const [isModalVisible, setModalVisible] = useState(false);
  const [isNewClient, setIsNewClient] = useState(false);
  const [customClientName, setCustomClientName] = useState("");
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [selectedClient, setSelectedClient] = useState("");
  const [time, setTime] = useState("");
  const [clientTab, setClientTab] = useState<"existing" | "new">("existing");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const addClient = useStore((state) => state.actions.addClient);

  // Modal states for payment
  const [isPaymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentAppId, setPaymentAppId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("150"); // Default suggestion

  const appointments = useStore((state) => state.appointments);
  const clients = useStore((state) => state.clients);

  const addAppointment = useStore((state) => state.actions.addAppointment);
  const updateAppointment = useStore(
    (state) => state.actions.updateAppointment,
  ); // We'll add this to store
  const deleteAppointment = useStore(
    (state) => state.actions.deleteAppointment,
  ); // We'll add this to store
  const completeAppointment = useStore(
    (state) => state.actions.completeAppointment,
  );

  const dailyAppointments = appointments.filter(
    (app) => app.date === selectedDate,
  );

  const handleSaveAppointment = async () => {
    let finalClientId = selectedClient;
    let clientNameForNotif = newClientName;

    if (clientTab === "new") {
      if (!newClientName || !time) {
        Alert.alert("שגיאה", "חובה להקליד שם לקוחה ושעה");
        return;
      }
      finalClientId = addClient({ name: newClientName, phone: newClientPhone });
    } else {
      const existingClient = clients.find((c) => c.id === selectedClient);
      clientNameForNotif = existingClient?.name || "";
      if (!finalClientId || !time) {
        Alert.alert("שגיאה", "חובה לבחור לקוחה ושעה");
        return;
      }
    }

    if (finalClientId && time) {
      const newNotificationId = await scheduleAppointmentNotification(
        selectedDate,
        time,
        clientNameForNotif,
      );

      if (editingAppId) {
        const existingApp = appointments.find((a) => a.id === editingAppId);
        if (existingApp?.notificationId) {
          try {
            await Notifications.cancelScheduledNotificationAsync(
              existingApp.notificationId,
            );
          } catch (e) {}
        }

        updateAppointment(editingAppId, {
          clientId: finalClientId,
          date: selectedDate,
          time,
          ...(newNotificationId ? { notificationId: newNotificationId } : {}),
        });
      } else {
        addAppointment({
          clientId: finalClientId,
          date: selectedDate,
          time,
          durationMinutes: 120,
          status: "PENDING",
          ...(newNotificationId ? { notificationId: newNotificationId } : {}),
        });
      }
      closeModal();
    }
  };

  const openAddModal = () => {
    setEditingAppId(null);
    setSelectedClient("");
    setTime("");
    setClientTab("existing");
    setNewClientName("");
    setNewClientPhone("");
    setModalVisible(true);
  };

  const openEditModal = (app: any) => {
    setEditingAppId(app.id);
    setSelectedClient(app.clientId);
    setTime(app.time);
    setClientTab("existing");
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingAppId(null);
    setSelectedClient("");
    setTime("");
    setClientTab("existing");
    setNewClientName("");
    setNewClientPhone("");
  };

  const handleDelete = (appId: string) => {
    Alert.alert("מחיקת תור", "האם את בטוחה שאת רוצה למחוק את התור הזה?", [
      { text: "ביטול", style: "cancel" },
      {
        text: "מחק",
        style: "destructive",
        onPress: async () => {
          const existingApp = appointments.find((a) => a.id === appId);
          if (existingApp?.notificationId) {
            try {
              await Notifications.cancelScheduledNotificationAsync(
                existingApp.notificationId,
              );
            } catch (e) {}
          }
          deleteAppointment(appId);
        },
      },
    ]);
  };

  const openPaymentModal = (appId: string) => {
    setPaymentAppId(appId);
    setPaymentAmount("150");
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
    acc[app.date] = { marked: true, dotColor: "#FF69B4" };
    return acc;
  }, {} as any);

  markedDates[selectedDate] = {
    ...markedDates[selectedDate],
    selected: true,
    selectedColor: "#FF69B4",
  };

  const sendWhatsAppReminder = (item: any) => {
    const client = clients.find((c) => c.id === item.clientId);
    if (!client || !client.phone) {
      Alert.alert("שגיאה", "ללקוחה זו חסר מספר טלפון במערכת.");
      return;
    }

    // Format date string for readability
    const [year, month, day] = item.date.split("-");
    const formattedDate = `${day}/${month}/${year}`;

    const message = `היי ${client.name}, רק מזכירה לך שיש לנו תור מחר (${formattedDate}) בשעה ${item.time}. אשמח לאישור הגעתך! 😊`;

    let phoneNum = client.phone.replace(/\D/g, "");
    if (phoneNum.startsWith("0")) {
      phoneNum = "972" + phoneNum.substring(1);
    }

    const url = `whatsapp://send?phone=${phoneNum}&text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("שגיאה", "יש לוודא שוואטסאפ מותקן על המכשיר.");
    });
  };

  const toggleConfirm = (item: any) => {
    updateAppointment(item.id, { isConfirmed: !item.isConfirmed });
  };

  return (
    <View style={styles.container}>
      <Calendar
        onDayPress={(day: any) => setSelectedDate(day.dateString)}
        markedDates={markedDates}
        theme={{
          todayTextColor: "#2d4150",
          arrowColor: "#FF69B4",
        }}
      />

      <View style={styles.headerRow}>
        <Text style={styles.title}>📅 תורים ל-{selectedDate}</Text>
        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={dailyAppointments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View
            style={[
              styles.appointmentCard,
              item.status === "DONE" && styles.doneCard,
            ]}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <View>
                <Text style={styles.appTime}>{item.time}</Text>
                <Text style={styles.appName}>
                  {clients.find((c) => c.id === item.clientId)?.name ||
                    item.clientId}
                </Text>
              </View>
              {item.isConfirmed && item.status === "PENDING" && (
                <View
                  style={{
                    backgroundColor: "#e6ffe6",
                    paddingHorizontal: 5,
                    paddingVertical: 2,
                    borderRadius: 5,
                    borderWidth: 1,
                    borderColor: "#4CAF50",
                  }}
                >
                  <Text
                    style={{
                      color: "#4CAF50",
                      fontSize: 10,
                      fontWeight: "bold",
                    }}
                  >
                    אושר
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.actionsRow}>
              {item.status === "PENDING" ? (
                <>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => sendWhatsAppReminder(item)}
                  >
                    <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => toggleConfirm(item)}
                  >
                    <Ionicons
                      name={
                        item.isConfirmed
                          ? "checkmark-circle"
                          : "checkmark-circle-outline"
                      }
                      size={22}
                      color={item.isConfirmed ? "#4CAF50" : "#ccc"}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons name="pencil" size={20} color="#666" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => handleDelete(item.id)}
                  >
                    <Ionicons name="trash" size={20} color="#ff4444" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.doneBtn}
                    onPress={() => openPaymentModal(item.id)}
                  >
                    <Text style={styles.doneBtnText}>סיום ותשלום</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <Text style={styles.paidText}>שולם ({item.price}₪)</Text>
              )}
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>אין תורים ליום זה</Text>
        }
      />

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingAppId ? "עריכת תור" : "קביעת תור חדש"}
            </Text>

            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  clientTab === "existing" && styles.activeTab,
                ]}
                onPress={() => setClientTab("existing")}
              >
                <Text
                  style={[
                    styles.tabText,
                    clientTab === "existing" && styles.activeTabText,
                  ]}
                >
                  לקוחה קיימת
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, clientTab === "new" && styles.activeTab]}
                onPress={() => setClientTab("new")}
              >
                <Text
                  style={[
                    styles.tabText,
                    clientTab === "new" && styles.activeTabText,
                  ]}
                >
                  לקוחה חדשה
                </Text>
              </TouchableOpacity>
            </View>

            {clientTab === "existing" ? (
              <>
                <Text style={[styles.label, { marginTop: 15 }]}>
                  בחרי לקוחה:
                </Text>
                <View style={[styles.pickerContainer, { marginBottom: 15 }]}>
                  <Picker
                    selectedValue={selectedClient}
                    onValueChange={(itemValue) => setSelectedClient(itemValue)}
                    style={
                      Platform.OS === "ios"
                        ? { width: "100%", height: 150 }
                        : { width: "100%" }
                    }
                    itemStyle={{ color: "#000", fontSize: 18, height: 150 }}
                  >
                    <Picker.Item label="בחרי לקוחה..." value="" color="#888" />
                    {clients.map((client) => (
                      <Picker.Item
                        key={client.id}
                        label={
                          client.name +
                          (client.phone ? " - " + client.phone : "")
                        }
                        value={client.id}
                        color="#000"
                      />
                    ))}
                  </Picker>
                </View>
              </>
            ) : (
              <>
                <Text style={[styles.label, { marginTop: 15 }]}>
                  שם לקוחה חדשה:
                </Text>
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
                  textAlign="right"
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
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  ((clientTab === "existing" && !selectedClient) ||
                    (clientTab === "new" && !newClientName) ||
                    !time) && { backgroundColor: "#ccc" },
                ]}
                onPress={handleSaveAppointment}
                disabled={
                  (clientTab === "existing" && !selectedClient) ||
                  (clientTab === "new" && !newClientName) ||
                  !time
                }
              >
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
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setPaymentModalVisible(false)}
              >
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
  container: { flex: 1, backgroundColor: "#f9f9f9" },
  headerRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
  },
  title: { fontSize: 20, fontWeight: "bold" },
  addButton: {
    backgroundColor: "#FF69B4",
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  appointmentCard: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 10,
    borderRadius: 10,
    elevation: 2,
  },
  doneCard: { backgroundColor: "#e6ffe6" },
  appTime: { fontSize: 18, fontWeight: "bold" },
  appName: { fontSize: 16, color: "#555" },
  doneBtn: {
    backgroundColor: "#4CAF50",
    padding: 10,
    borderRadius: 8,
    justifyContent: "center",
  },
  doneBtnText: { color: "#fff", fontWeight: "bold" },
  paidText: { color: "#2e7d32", fontWeight: "bold", alignSelf: "center" },
  emptyText: { textAlign: "center", marginTop: 20, color: "#888" },
  actionsRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBtn: { padding: 5 },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    backgroundColor: "#fff",
    margin: 20,
    padding: 20,
    borderRadius: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
  },
  label: { fontSize: 16, textAlign: "right", marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
    textAlign: "right",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginBottom: 15,
  },
  picker: {},
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  cancelBtn: {
    backgroundColor: "#999",
    padding: 12,
    borderRadius: 8,
    flex: 1,
    marginRight: 5,
    alignItems: "center",
  },
  saveBtn: {
    backgroundColor: "#FF69B4",
    padding: 12,
    borderRadius: 8,
    flex: 1,
    marginLeft: 5,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "bold" },
  tabContainer: {
    flexDirection: "row-reverse",
    backgroundColor: "#eee",
    borderRadius: 8,
    padding: 3,
    marginTop: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: "#fff",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  tabText: { fontSize: 14, color: "#666" },
  activeTabText: { color: "#FF69B4", fontWeight: "bold" },
});
