import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, Chip, InlineNote, Loading, Row, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  ApiError,
  fetchConsultationRequests,
  fetchFacilityMe,
  fetchLabOrders,
  fetchLabTests,
  fetchMedications,
  fetchMySchedule,
  fetchPharmacyOrders,
  fetchPharmacyStock,
  fetchPrescriptions,
  fetchProviderMe,
  respondConsultationRemote,
  saveFacilityProfile,
  saveMySchedule,
  savePharmacyStock,
  saveProviderProfile,
  updateLabOrderStatusRemote,
  updatePharmacyOrderRemote,
  type ConsultationRequest,
  type FacilityProfile,
  type LabOrder,
  type Medication,
  type PharmacyOrder,
  type Prescription,
  type ProviderMe,
  type ProviderProfile,
  type ScheduleSlot,
  type StockItem,
} from '@/lib/api';
import { useApp } from '@/store/app-store';

const roleLabels: Record<string, string> = {
  doctor: 'Doctor',
  nurse: 'Nurse',
  hospital: 'Hospital / Clinic',
  pharmacy: 'Pharmacy',
  laboratory: 'Laboratory',
};

const orderStatusMeta: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: 'New', bg: colors.goldSoft, fg: '#8A6317' },
  confirmed: { label: 'Confirmed', bg: colors.blueSoft, fg: colors.blue },
  preparing: { label: 'Preparing', bg: colors.purpleSoft, fg: colors.purple },
  ready: { label: 'Ready', bg: colors.primarySoft, fg: colors.primary },
  delivered: { label: 'Delivered', bg: colors.primarySoft, fg: colors.primary },
  cancelled: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

const labStatusMeta: Record<string, { label: string; bg: string; fg: string }> = {
  requested: { label: 'Requested', bg: colors.goldSoft, fg: '#8A6317' },
  scheduled: { label: 'Scheduled', bg: colors.blueSoft, fg: colors.blue },
  sample_collected: { label: 'Sample collected', bg: colors.purpleSoft, fg: colors.purple },
  resulted: { label: 'Resulted', bg: colors.primarySoft, fg: colors.primary },
  cancelled: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

const rxStatusMeta: Record<string, { label: string; bg: string; fg: string }> = {
  active: { label: 'Active', bg: colors.primarySoft, fg: colors.primary },
  dispensed: { label: 'Dispensed', bg: colors.blueSoft, fg: colors.blue },
  cancelled: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

const consultStatusMeta: Record<string, { label: string; bg: string; fg: string }> = {
  requested: { label: 'New request', bg: colors.goldSoft, fg: '#8A6317' },
  confirmed: { label: 'Confirmed', bg: colors.primarySoft, fg: colors.primary },
  declined: { label: 'Declined', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  multiline?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.inkFaint}
        multiline={multiline}
        style={[styles.input, multiline && { height: 84, textAlignVertical: 'top', paddingTop: 12 }]}
      />
    </View>
  );
}

const toText = (value: string | null | undefined) => value ?? '';

export default function ProviderScreen() {
  const { auth, backend } = useApp();
  const [me, setMe] = useState<ProviderMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const [facilityName, setFacilityName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');

  const [pharmacyOrders, setPharmacyOrders] = useState<PharmacyOrder[]>([]);
  const [labOrders, setLabOrders] = useState<LabOrder[]>([]);
  const [labTests, setLabTests] = useState<{ code: string; name: string }[]>([]);
  const [myPrescriptions, setMyPrescriptions] = useState<Prescription[]>([]);
  const [resultRefs, setResultRefs] = useState<Record<string, string>>({});
  const [orderBusy, setOrderBusy] = useState<string | null>(null);
  const [workspaceError, setWorkspaceError] = useState('');

  const [facility, setFacility] = useState<FacilityProfile | null>(null);
  const [facilityType, setFacilityType] = useState('hospital');
  const [departmentsText, setDepartmentsText] = useState('');
  const [bedsTotal, setBedsTotal] = useState('');
  const [bedsAvailable, setBedsAvailable] = useState('');
  const [emergencyCapacity, setEmergencyCapacity] = useState('');
  const [facilitySaving, setFacilitySaving] = useState(false);
  const [facilitySaved, setFacilitySaved] = useState(false);

  const [medications, setMedications] = useState<Medication[]>([]);
  const [stock, setStock] = useState<StockItem[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<string, { qty: string; price: string }>>({});
  const [stockQuery, setStockQuery] = useState('');
  const [stockSavingId, setStockSavingId] = useState<string | null>(null);
  const [stockSavedId, setStockSavedId] = useState<string | null>(null);

  const [scheduleDraft, setScheduleDraft] = useState<Record<number, { on: boolean; start: string; end: string }>>({});
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleSaved, setScheduleSaved] = useState(false);
  const [consultRequests, setConsultRequests] = useState<ConsultationRequest[]>([]);
  const [consultBusy, setConsultBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!me || me.status !== 'active') return;
    if (me.role === 'pharmacy') {
      fetchPharmacyOrders()
        .then((result) => setPharmacyOrders(result.orders))
        .catch(() => {});
      Promise.all([fetchMedications(), fetchPharmacyStock()])
        .then(([medResult, stockResult]) => {
          setMedications(medResult.medications);
          setStock(stockResult.stock);
          const drafts: Record<string, { qty: string; price: string }> = {};
          for (const item of stockResult.stock) {
            drafts[item.medicationId] = {
              qty: String(item.quantity),
              price: item.price === null ? '' : String(item.price),
            };
          }
          setStockDrafts(drafts);
        })
        .catch(() => {});
    }
    if (me.role === 'laboratory' || me.role === 'hospital') {
      fetchLabOrders()
        .then((result) => setLabOrders(result.orders))
        .catch(() => {});
      fetchLabTests()
        .then((result) => setLabTests(result.tests))
        .catch(() => {});
    }
    if (me.role === 'doctor' || me.role === 'hospital') {
      fetchPrescriptions()
        .then((result) => setMyPrescriptions(result.prescriptions))
        .catch(() => {});
    }
    if (me.role === 'doctor' || me.role === 'nurse') {
      fetchMySchedule()
        .then((result) => {
          const draft: Record<number, { on: boolean; start: string; end: string }> = {};
          for (const slot of result.schedule as ScheduleSlot[]) {
            draft[slot.day] = { on: true, start: slot.start, end: slot.end };
          }
          setScheduleDraft(draft);
        })
        .catch(() => {});
      fetchConsultationRequests()
        .then((result) => setConsultRequests(result.requests))
        .catch(() => {});
    }
    if (me.role === 'hospital') {
      fetchFacilityMe()
        .then((result) => {
          setFacility(result.facility);
          if (result.facility) {
            setFacilityType(result.facility.facilityType ?? 'hospital');
            setDepartmentsText(result.facility.departments.join('\n'));
            setBedsTotal(result.facility.bedsTotal === null ? '' : String(result.facility.bedsTotal));
            setBedsAvailable(result.facility.bedsAvailable === null ? '' : String(result.facility.bedsAvailable));
            setEmergencyCapacity(String(result.facility.emergencyCapacity || ''));
          }
        })
        .catch(() => {});
    }
  }, [me]);

  const saveFacility = async () => {
    if (facilitySaving) return;
    setFacilitySaving(true);
    setWorkspaceError('');
    setFacilitySaved(false);
    try {
      const result = await saveFacilityProfile({
        facilityType,
        departments: departmentsText.split('\n').map((line) => line.trim()).filter(Boolean),
        bedsTotal: bedsTotal.trim() === '' ? null : Number(bedsTotal),
        bedsAvailable: bedsAvailable.trim() === '' ? null : Number(bedsAvailable),
        emergencyCapacity: emergencyCapacity.trim() === '' ? 0 : Number(emergencyCapacity),
      });
      setFacility(result.facility);
      setFacilitySaved(true);
      setTimeout(() => setFacilitySaved(false), 3000);
    } catch (err) {
      workspaceFail(err);
    } finally {
      setFacilitySaving(false);
    }
  };

  const workspaceFail = (err: unknown) =>
    setWorkspaceError(err instanceof ApiError ? err.message : 'Action failed. Try again.');

  const advancePharmacyOrder = async (order: PharmacyOrder, status: string) => {
    if (orderBusy) return;
    setOrderBusy(order.id);
    setWorkspaceError('');
    try {
      const result = await updatePharmacyOrderRemote(order.id, { status, claim: true });
      setPharmacyOrders((current) => current.map((item) => (item.id === order.id ? result.order : item)));
    } catch (err) {
      workspaceFail(err);
    } finally {
      setOrderBusy(null);
    }
  };

  const saveStockItem = async (medicationId: string) => {
    if (stockSavingId) return;
    const draft = stockDrafts[medicationId];
    if (!draft) return;
    const quantity = draft.qty.trim() === '' ? 0 : Number(draft.qty);
    const price = draft.price.trim() === '' ? null : Number(draft.price);
    if (!Number.isInteger(quantity) || quantity < 0) {
      setWorkspaceError('Quantity must be a whole number');
      return;
    }
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setWorkspaceError('Price must be a positive number');
      return;
    }
    setStockSavingId(medicationId);
    setWorkspaceError('');
    setStockSavedId(null);
    try {
      const result = await savePharmacyStock([{ medicationId, quantity, price }]);
      setStock(result.stock);
      setStockSavedId(medicationId);
      setTimeout(() => setStockSavedId((current) => (current === medicationId ? null : current)), 2500);
    } catch (err) {
      workspaceFail(err);
    } finally {
      setStockSavingId(null);
    }
  };

  const saveSchedule = async () => {
    if (scheduleSaving) return;
    const slots = Object.entries(scheduleDraft)
      .filter(([, slot]) => slot.on)
      .map(([day, slot]) => ({ day: Number(day), start: slot.start.trim(), end: slot.end.trim() }));
    setScheduleSaving(true);
    setWorkspaceError('');
    setScheduleSaved(false);
    try {
      const result = await saveMySchedule(slots);
      const draft: Record<number, { on: boolean; start: string; end: string }> = {};
      for (const slot of result.schedule) {
        draft[slot.day] = { on: true, start: slot.start, end: slot.end };
      }
      setScheduleDraft(draft);
      setScheduleSaved(true);
      setTimeout(() => setScheduleSaved(false), 3000);
    } catch (err) {
      workspaceFail(err);
    } finally {
      setScheduleSaving(false);
    }
  };

  const respondConsult = async (request: ConsultationRequest, action: 'confirm' | 'decline') => {
    if (consultBusy) return;
    setConsultBusy(request.id);
    setWorkspaceError('');
    try {
      const result = await respondConsultationRemote(request.id, action);
      setConsultRequests((current) =>
        current.map((item) => (item.id === request.id ? { ...item, ...result.request } : item)),
      );
    } catch (err) {
      workspaceFail(err);
    } finally {
      setConsultBusy(null);
    }
  };

  const advanceLabOrder = async (order: LabOrder, status: string) => {
    if (orderBusy) return;
    setOrderBusy(order.id);
    setWorkspaceError('');
    try {
      const result = await updateLabOrderStatusRemote(order.id, {
        status,
        ...(status === 'resulted' && resultRefs[order.id]?.trim()
          ? { resultRef: resultRefs[order.id].trim() }
          : {}),
      });
      setLabOrders((current) => current.map((item) => (item.id === order.id ? result.order : item)));
    } catch (err) {
      workspaceFail(err);
    } finally {
      setOrderBusy(null);
    }
  };

  useEffect(() => {
    let active = true;
    fetchProviderMe()
      .then((result) => {
        if (!active) return;
        setMe(result);
        const profile: ProviderProfile | null = result.profile;
        if (profile) {
          setFacilityName(toText(profile.facilityName));
          setSpecialization(toText(profile.specialization));
          setLicenseNumber(toText(profile.licenseNumber));
          setPhone(toText(profile.phone));
          setCity(toText(profile.city));
          setBio(toText(profile.bio));
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not load provider profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const role = me?.role ?? auth.user?.role ?? 'patient';
  const status = me?.status ?? auth.user?.status ?? 'active';
  const isProvider = ['doctor', 'nurse', 'hospital', 'pharmacy', 'laboratory'].includes(role);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await saveProviderProfile({
        facilityName,
        specialization,
        licenseNumber,
        phone,
        city,
        bio,
      });
      setMe((current) => (current ? { ...current, profile: result.profile } : current));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader
        title="Provider dashboard"
        subtitle={roleLabels[role] ?? 'Healthcare provider'}
      />

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ gap: 3, flex: 1 }}>
            <Text style={styles.cardTitle}>{auth.user?.name ?? 'Provider account'}</Text>
            <Text style={styles.cardSub}>
              {roleLabels[role] ?? role}
              {me?.profile?.facilityName ? ` • ${me.profile.facilityName}` : ''}
            </Text>
          </View>
          <Tag
            label={status === 'active' ? 'Verified' : status === 'pending' ? 'Pending review' : 'Suspended'}
            background={
              status === 'active'
                ? colors.primarySoft
                : status === 'pending'
                  ? colors.goldSoft
                  : colors.emergencySoft
            }
            color={
              status === 'active' ? colors.primary : status === 'pending' ? '#8A6317' : colors.emergencyDark
            }
            icon={status === 'active' ? 'checkmark-circle' : 'time-outline'}
          />
        </Row>
        {status === 'pending' ? (
          <InlineNote icon="hourglass-outline" tone="warn">
            Your provider account is under review by the MEDILINK team. Complete your
            professional profile below — verification is required before you can receive
            patients or dispense prescriptions.
          </InlineNote>
        ) : status === 'suspended' ? (
          <InlineNote icon="ban-outline" tone="warn">
            This account has been suspended. Contact MEDILINK support if you believe this is a mistake.
          </InlineNote>
        ) : (
          <InlineNote icon="shield-checkmark-outline" tone="success">
            Your account is verified{me?.profile?.verifiedAt ? ` since ${me.profile.verifiedAt.slice(0, 10)}` : ''}.
          </InlineNote>
        )}
        {backend === 'offline' ? (
          <InlineNote icon="cloud-offline-outline" tone="warn">
            API unreachable — profile changes will fail until the backend reconnects.
          </InlineNote>
        ) : null}
      </Card>

      {isProvider ? (
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionLabel}>Professional profile</Text>
          <FormField
            label="Facility / practice name"
            value={facilityName}
            onChangeText={setFacilityName}
            placeholder="e.g. Accra Specialist Clinic"
          />
          <FormField
            label="Specialisation"
            value={specialization}
            onChangeText={setSpecialization}
            placeholder={role === 'hospital' ? 'e.g. General medicine, Maternity' : 'e.g. Cardiology, Paediatrics'}
          />
          <FormField
            label="License / registration number"
            value={licenseNumber}
            onChangeText={setLicenseNumber}
            placeholder="e.g. MDC-2024-00123"
          />
          <FormField label="Practice phone" value={phone} onChangeText={setPhone} placeholder="024 000 0000" />
          <FormField label="City" value={city} onChangeText={setCity} placeholder="e.g. Accra" />
          <FormField
            label="About"
            value={bio}
            onChangeText={setBio}
            placeholder="Brief professional summary shown to patients"
            multiline
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {saved ? (
            <Row gap={6} style={{ alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
              <Text style={styles.saved}>Profile saved</Text>
            </Row>
          ) : null}
          <Button
            label={saving ? 'Saving…' : 'Save profile'}
            icon="save-outline"
            disabled={saving}
            onPress={save}
          />
        </Card>
      ) : (
        <Card style={{ gap: 8 }}>
          <Text style={styles.sectionLabel}>Provider tools</Text>
          <InlineNote icon="information-circle-outline">
            Patient accounts manage family health here. Healthcare providers register with a
            provider role to unlock schedules, patient records with consent, prescriptions and
            earnings dashboards in the next release.
          </InlineNote>
        </Card>
      )}

      {workspaceError ? (
        <InlineNote icon="alert-circle-outline" tone="warn">
          {workspaceError}
        </InlineNote>
      ) : null}

      {role === 'pharmacy' && status === 'active' ? (
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Pharmacy orders</Text>
          <Text style={styles.hint}>
            Orders appear here for all verified pharmacies until one accepts. Only verified
            pharmacies can dispense prescription items.
          </Text>
          {pharmacyOrders.length === 0 ? (
            <Text style={styles.emptyText}>No orders yet.</Text>
          ) : (
            pharmacyOrders.map((order) => {
              const meta = orderStatusMeta[order.status] ?? orderStatusMeta.pending;
              const busy = orderBusy === order.id;
              return (
                <View key={order.id} style={styles.orderBox}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.orderTitle}>
                        {order.items.map((item) => `${item.name}${item.qty > 1 ? ` ×${item.qty}` : ''}`).join(', ')}
                      </Text>
                      <Text style={styles.orderMeta}>
                        {order.fulfilment === 'delivery' ? `Delivery — ${order.address ?? ''}` : 'Pharmacy pickup'}
                        {order.prescriptionId ? ' • Against prescription' : ''}
                      </Text>
                    </View>
                    <Tag label={meta.label} background={meta.bg} color={meta.fg} />
                  </Row>
                  {order.status !== 'delivered' && order.status !== 'cancelled' ? (
                    <Row gap={8} style={{ flexWrap: 'wrap' }}>
                      {order.status === 'pending' ? (
                        <>
                          <Button label={busy ? '…' : 'Accept'} size="sm" disabled={!!orderBusy} onPress={() => advancePharmacyOrder(order, 'confirmed')} />
                          <Button label="Decline" size="sm" variant="ghost" disabled={!!orderBusy} onPress={() => advancePharmacyOrder(order, 'cancelled')} />
                        </>
                      ) : null}
                      {order.status === 'confirmed' ? (
                        <Button label={busy ? '…' : 'Start preparing'} size="sm" disabled={!!orderBusy} onPress={() => advancePharmacyOrder(order, 'preparing')} />
                      ) : null}
                      {order.status === 'preparing' ? (
                        <Button label={busy ? '…' : 'Mark ready'} size="sm" disabled={!!orderBusy} onPress={() => advancePharmacyOrder(order, 'ready')} />
                      ) : null}
                      {order.status === 'ready' ? (
                        <Button label={busy ? '…' : 'Mark delivered'} size="sm" variant="gold" disabled={!!orderBusy} onPress={() => advancePharmacyOrder(order, 'delivered')} />
                      ) : null}
                    </Row>
                  ) : null}
                </View>
              );
            })
          )}
        </Card>
      ) : null}

      {role === 'pharmacy' && status === 'active' ? (
        <Card style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.sectionLabel}>Stock &amp; inventory</Text>
            <Tag
              label={`${stock.filter((item) => item.quantity > 0).length} items in stock`}
              background={colors.primarySoft}
              color={colors.primary}
            />
          </Row>
          <Text style={styles.hint}>
            Set quantities and prices for the shared medicine catalogue. Patients see items with stock
            when browsing verified pharmacies.
          </Text>
          <TextInput
            value={stockQuery}
            onChangeText={setStockQuery}
            placeholder="Search medicines…"
            placeholderTextColor={colors.inkFaint}
            style={styles.input}
          />
          {medications.length === 0 ? (
            <Text style={styles.emptyText}>Loading catalogue…</Text>
          ) : (
            medications
              .filter((med) =>
                [med.name, med.strength ?? '', med.form ?? '', med.category]
                  .join(' ')
                  .toLowerCase()
                  .includes(stockQuery.trim().toLowerCase()),
              )
              .map((med) => {
                const item = stock.find((entry) => entry.medicationId === med.id);
                const draft = stockDrafts[med.id] ?? {
                  qty: item ? String(item.quantity) : '0',
                  price: item?.price != null ? String(item.price) : med.basePrice != null ? String(med.basePrice) : '',
                };
                const saving = stockSavingId === med.id;
                return (
                  <View key={med.id} style={styles.stockRow}>
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text style={styles.stockName} numberOfLines={1}>
                        {med.name}
                        {med.strength ? ` ${med.strength}` : ''}
                      </Text>
                      <Text style={styles.orderMeta} numberOfLines={1}>
                        {[med.form, med.category].filter(Boolean).join(' • ')}
                        {item && item.quantity <= 0 ? ' • out of stock' : ''}
                      </Text>
                    </View>
                    <TextInput
                      value={draft.qty}
                      onChangeText={(text) =>
                        setStockDrafts((current) => ({
                          ...current,
                          [med.id]: { ...draft, qty: text.replace(/[^0-9]/g, '') },
                        }))
                      }
                      placeholder="Qty"
                      keyboardType="number-pad"
                      style={[styles.stockInput, { width: 58 }]}
                    />
                    <TextInput
                      value={draft.price}
                      onChangeText={(text) =>
                        setStockDrafts((current) => ({
                          ...current,
                          [med.id]: { ...draft, price: text.replace(/[^0-9.]/g, '') },
                        }))
                      }
                      placeholder="GHS"
                      keyboardType="decimal-pad"
                      style={[styles.stockInput, { width: 74 }]}
                    />
                    <Pressable
                      onPress={() => saveStockItem(med.id)}
                      disabled={saving || stockSavingId !== null}
                      style={({ pressed }) => [
                        styles.stockSave,
                        (saving || stockSavingId !== null) && { opacity: 0.5 },
                        pressed && { opacity: 0.8 },
                      ]}>
                      {stockSavedId === med.id ? (
                        <Ionicons name="checkmark" size={15} color={colors.primary} />
                      ) : (
                        <Ionicons name="save-outline" size={15} color={colors.primary} />
                      )}
                    </Pressable>
                  </View>
                );
              })
          )}
        </Card>
      ) : null}

      {role === 'hospital' && status === 'active' ? (
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionLabel}>Facility management</Text>
          <Text style={styles.hint}>
            Departments and bed availability shown to patients searching for care
            {facility?.updatedAt ? ` • last updated ${facility.updatedAt.slice(0, 10)}` : ''}.
          </Text>
          <View style={{ gap: 6 }}>
            <Text style={styles.fieldLabel}>Facility type</Text>
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              {(['hospital', 'clinic', 'maternity', 'diagnostic'] as const).map((type) => (
                <Chip
                  key={type}
                  label={type[0].toUpperCase() + type.slice(1)}
                  active={facilityType === type}
                  onPress={() => setFacilityType(type)}
                />
              ))}
            </Row>
          </View>
          <View style={{ gap: 4 }}>
            <Text style={styles.fieldLabel}>Departments — one per line</Text>
            <TextInput
              value={departmentsText}
              onChangeText={setDepartmentsText}
              placeholder={'General medicine\nMaternity\nPaediatrics\nLaboratory'}
              multiline
              style={[styles.input, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
            />
          </View>
          <View style={styles.fieldRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Total beds</Text>
              <TextInput
                value={bedsTotal}
                onChangeText={setBedsTotal}
                placeholder="e.g. 120"
                keyboardType="number-pad"
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Beds available</Text>
              <TextInput
                value={bedsAvailable}
                onChangeText={setBedsAvailable}
                placeholder="e.g. 34"
                keyboardType="number-pad"
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Emergency bays</Text>
              <TextInput
                value={emergencyCapacity}
                onChangeText={setEmergencyCapacity}
                placeholder="e.g. 8"
                keyboardType="number-pad"
                style={styles.input}
              />
            </View>
          </View>
          {facilitySaved ? (
            <Row gap={6} style={{ alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
              <Text style={styles.saved}>Facility details saved</Text>
            </Row>
          ) : null}
          <Button
            label={facilitySaving ? 'Saving…' : 'Save facility details'}
            icon="business-outline"
            variant="soft"
            disabled={facilitySaving}
            onPress={saveFacility}
          />
        </Card>
      ) : null}

      {['laboratory', 'hospital'].includes(role) && status === 'active' ? (
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Laboratory orders</Text>
          {labOrders.length === 0 ? (
            <Text style={styles.emptyText}>No lab orders yet.</Text>
          ) : (
            labOrders.map((order) => {
              const meta = labStatusMeta[order.status] ?? labStatusMeta.requested;
              const busy = orderBusy === order.id;
              const testNames = order.testCodes
                .map((code) => labTests.find((test) => test.code === code)?.name ?? code)
                .join(', ');
              const next: Record<string, { status: string; label: string }> = {
                requested: { status: 'scheduled', label: 'Schedule' },
                scheduled: { status: 'sample_collected', label: 'Sample collected' },
                sample_collected: { status: 'resulted', label: 'Mark resulted' },
              };
              const step = next[order.status];
              return (
                <View key={order.id} style={styles.orderBox}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.orderTitle}>{testNames}</Text>
                      <Text style={styles.orderMeta}>
                        {order.patientName}
                        {order.scheduledDate ? ` • ${order.scheduledDate}` : ''}
                        {` • GH₵${order.total.toFixed(0)}`}
                      </Text>
                    </View>
                    <Tag label={meta.label} background={meta.bg} color={meta.fg} />
                  </Row>
                  {order.status === 'sample_collected' ? (
                    <TextInput
                      value={resultRefs[order.id] ?? ''}
                      onChangeText={(text) => setResultRefs((current) => ({ ...current, [order.id]: text }))}
                      placeholder="Result reference (optional)"
                      style={styles.refInput}
                    />
                  ) : null}
                  {step || order.status === 'requested' || order.status === 'scheduled' ? (
                    <Row gap={8} style={{ flexWrap: 'wrap' }}>
                      {step ? (
                        <Button
                          label={busy ? '…' : step.label}
                          size="sm"
                          disabled={!!orderBusy}
                          onPress={() => advanceLabOrder(order, step.status)}
                        />
                      ) : null}
                      {order.status === 'requested' || order.status === 'scheduled' ? (
                        <Button
                          label="Cancel"
                          size="sm"
                          variant="ghost"
                          disabled={!!orderBusy}
                          onPress={() => advanceLabOrder(order, 'cancelled')}
                        />
                      ) : null}
                    </Row>
                  ) : null}
                </View>
              );
            })
          )}
        </Card>
      ) : null}

      {['doctor', 'nurse'].includes(role) && status === 'active' ? (
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionLabel}>Weekly availability</Text>
          <Text style={styles.hint}>
            Patients can only book consultation slots inside these hours. Times are 24-hour HH:MM.
          </Text>
          {DAY_ORDER.map((day) => {
            const slot = scheduleDraft[day] ?? { on: false, start: '09:00', end: '17:00' };
            return (
              <View key={day} style={styles.scheduleRow}>
                <Pressable
                  onPress={() =>
                    setScheduleDraft((current) => ({
                      ...current,
                      [day]: { ...slot, on: !slot.on },
                    }))
                  }
                  style={[styles.dayToggle, slot.on && styles.dayToggleOn]}>
                  <Text style={[styles.dayToggleText, slot.on && styles.dayToggleTextOn]}>
                    {DAY_NAMES[day]}
                  </Text>
                </Pressable>
                {slot.on ? (
                  <>
                    <TextInput
                      value={slot.start}
                      onChangeText={(text) =>
                        setScheduleDraft((current) => ({
                          ...current,
                          [day]: { ...slot, start: text },
                        }))
                      }
                      placeholder="09:00"
                      keyboardType="numbers-and-punctuation"
                      style={[styles.stockInput, { width: 64 }]}
                    />
                    <Text style={styles.scheduleDash}>–</Text>
                    <TextInput
                      value={slot.end}
                      onChangeText={(text) =>
                        setScheduleDraft((current) => ({
                          ...current,
                          [day]: { ...slot, end: text },
                        }))
                      }
                      placeholder="17:00"
                      keyboardType="numbers-and-punctuation"
                      style={[styles.stockInput, { width: 64 }]}
                    />
                  </>
                ) : (
                  <Text style={styles.scheduleOff}>Not available</Text>
                )}
              </View>
            );
          })}
          {scheduleSaved ? (
            <Row gap={6} style={{ alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
              <Text style={styles.saved}>Availability saved</Text>
            </Row>
          ) : null}
          <Button
            label={scheduleSaving ? 'Saving…' : 'Save availability'}
            icon="time-outline"
            variant="soft"
            disabled={scheduleSaving}
            onPress={saveSchedule}
          />
        </Card>
      ) : null}

      {['doctor', 'nurse'].includes(role) && status === 'active' ? (
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Consultation requests</Text>
          <Text style={styles.hint}>
            Patients request slots within your availability. Confirming updates their appointment.
          </Text>
          {consultRequests.length === 0 ? (
            <Text style={styles.emptyText}>No consultation requests yet.</Text>
          ) : (
            consultRequests.map((request) => {
              const busy = consultBusy === request.id;
              const meta = consultStatusMeta[request.status] ?? consultStatusMeta.requested;
              return (
                <View key={request.id} style={styles.orderBox}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.orderTitle}>
                        {request.memberName} • {request.date} {request.time}
                      </Text>
                      <Text style={styles.orderMeta}>
                        {request.mode} • {request.reason}
                      </Text>
                    </View>
                    <Tag label={meta.label} background={meta.bg} color={meta.fg} />
                  </Row>
                  {request.status === 'requested' ? (
                    <Row gap={8}>
                      <Button
                        label={busy ? '…' : 'Confirm'}
                        size="sm"
                        disabled={!!consultBusy}
                        onPress={() => respondConsult(request, 'confirm')}
                      />
                      <Button
                        label="Decline"
                        size="sm"
                        variant="ghost"
                        disabled={!!consultBusy}
                        onPress={() => respondConsult(request, 'decline')}
                      />
                    </Row>
                  ) : null}
                </View>
              );
            })
          )}
        </Card>
      ) : null}

      {['doctor', 'hospital'].includes(role) && status === 'active' ? (
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Prescriptions issued</Text>
          {myPrescriptions.length === 0 ? (
            <Text style={styles.emptyText}>No prescriptions issued yet. Use the Prescriptions screen to create one.</Text>
          ) : (
            myPrescriptions.map((rx) => {
              const meta = rxStatusMeta[rx.status] ?? rxStatusMeta.active;
              return (
                <View key={rx.id} style={styles.orderBox}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.orderTitle}>{rx.patientName}</Text>
                      <Text style={styles.orderMeta}>
                        {rx.items.length} item{rx.items.length > 1 ? 's' : ''} • {rx.createdAt.slice(0, 10)}
                        {rx.patientPhone ? ` • ${rx.patientPhone}` : ''}
                      </Text>
                    </View>
                    <Tag label={meta.label} background={meta.bg} color={meta.fg} />
                  </Row>
                </View>
              );
            })
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  cardSub: { fontSize: 12, color: colors.inkSoft },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    height: 46,
    fontSize: 14,
    color: colors.ink,
  },
  error: { fontSize: 12, fontWeight: '600', color: colors.emergencyDark },
  saved: { fontSize: 12, fontWeight: '700', color: colors.primary },
  fieldRow: { flexDirection: 'row', gap: 10 },
  hint: { fontSize: 11, color: colors.inkSoft, lineHeight: 16 },
  emptyText: { fontSize: 12, color: colors.inkFaint, fontStyle: 'italic' },
  orderBox: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 12,
    gap: 9,
    backgroundColor: colors.surfaceMuted,
  },
  orderTitle: { fontSize: 13, fontWeight: '700', color: colors.ink },
  orderMeta: { fontSize: 10.5, color: colors.inkSoft },
  refInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
    color: colors.ink,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  stockName: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  stockInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    height: 34,
    fontSize: 12,
    color: colors.ink,
  },
  stockSave: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayToggle: {
    width: 52,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayToggleOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayToggleText: { fontSize: 10.5, fontWeight: '800', color: colors.inkSoft },
  dayToggleTextOn: { color: colors.white },
  scheduleDash: { fontSize: 12, color: colors.inkFaint },
  scheduleOff: { fontSize: 11, color: colors.inkFaint, fontStyle: 'italic' },
});
