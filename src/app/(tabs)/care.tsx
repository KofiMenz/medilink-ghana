import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Avatar, Button, Card, EmptyState, IconBadge, Row, SearchField, Segmented, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { doctors, hospitals, labTests, pharmacies } from '@/data/care';
import {
  fetchFacilities,
  fetchVerifiedClinicians,
  fetchVerifiedPharmacies,
  type FacilityListing,
  type VerifiedClinician,
  type VerifiedPharmacy,
} from '@/lib/api';

type CareTab = 'hospitals' | 'doctors' | 'pharmacies' | 'labs';

const tabs: { key: CareTab; label: string }[] = [
  { key: 'hospitals', label: 'Hospitals' },
  { key: 'doctors', label: 'Doctors' },
  { key: 'pharmacies', label: 'Pharmacies' },
  { key: 'labs', label: 'Labs' },
];

function resolveTab(value?: string): CareTab {
  return tabs.some((tab) => tab.key === value) ? (value as CareTab) : 'hospitals';
}

export default function CareScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = resolveTab(params.tab);
  const [query, setQuery] = useState('');
  const [liveFacilities, setLiveFacilities] = useState<FacilityListing[]>([]);
  const [livePharmacies, setLivePharmacies] = useState<VerifiedPharmacy[]>([]);
  const [liveClinicians, setLiveClinicians] = useState<VerifiedClinician[]>([]);

  useEffect(() => {
    fetchFacilities()
      .then((result) => setLiveFacilities(result.facilities))
      .catch(() => {});
    fetchVerifiedPharmacies()
      .then((result) => setLivePharmacies(result.pharmacies))
      .catch(() => {});
    fetchVerifiedClinicians()
      .then((result) => setLiveClinicians(result.clinicians))
      .catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();

  const filteredLiveFacilities = useMemo(
    () =>
      liveFacilities.filter((facility) =>
        [facility.name, facility.city ?? '', facility.facilityType ?? '', ...facility.departments]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
    [liveFacilities, q],
  );

  const filteredLivePharmacies = useMemo(
    () =>
      livePharmacies.filter((pharmacy) =>
        [pharmacy.name, pharmacy.city ?? ''].join(' ').toLowerCase().includes(q),
      ),
    [livePharmacies, q],
  );

  const filteredLiveClinicians = useMemo(
    () =>
      liveClinicians.filter((clinician) =>
        [clinician.name, clinician.specialization ?? '', clinician.facilityName ?? '', clinician.city ?? '', clinician.role]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
    [liveClinicians, q],
  );

  const filteredHospitals = useMemo(
    () =>
      hospitals.filter((hospital) =>
        [hospital.name, hospital.area, hospital.city, hospital.type, ...hospital.services]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
    [q],
  );
  const filteredDoctors = useMemo(
    () =>
      doctors.filter((doctor) =>
        [doctor.name, doctor.specialty, doctor.city, doctor.hospitalName, ...doctor.languages]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
    [q],
  );
  const filteredPharmacies = useMemo(
    () =>
      pharmacies.filter((pharmacy) =>
        [pharmacy.name, pharmacy.area, pharmacy.city, ...pharmacy.services]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
    [q],
  );
  const filteredLabs = useMemo(
    () =>
      labTests.filter((test) =>
        [test.name, test.lab, test.city, test.category].join(' ').toLowerCase().includes(q),
      ),
    [q],
  );

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Find care</Text>
          <Text style={styles.title}>Care near you</Text>
        </View>
        <View style={styles.location}>
          <Ionicons name="location" size={13} color={colors.primary} />
          <Text style={styles.locationText}>Accra</Text>
        </View>
      </View>

      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search hospitals, doctors, medicines…"
      />

      <Segmented
        items={tabs}
        value={tab}
        onChange={(next) => router.setParams({ tab: next as string })}
      />

      {tab === 'hospitals' ? (
        <View style={{ gap: 11 }}>
          {filteredLiveFacilities.length > 0 ? (
            <View style={{ gap: 9 }}>
              <View style={styles.listHead}>
                <Text style={styles.listTitle}>Verified facilities</Text>
                <Text style={styles.listHint}>Registered on MediLink</Text>
              </View>
              {filteredLiveFacilities.map((facility) => (
                <Card key={facility.userId} style={{ gap: 9 }}>
                  <Row gap={11}>
                    <IconBadge name="business" color={colors.primary} background={colors.primarySoft} size={44} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {facility.name}
                      </Text>
                      <Text style={styles.cardMeta} numberOfLines={1}>
                        {(facility.facilityType ?? 'Facility') + (facility.city ? ` • ${facility.city}` : '')}
                      </Text>
                      <Row gap={6} style={{ marginTop: 3, flexWrap: 'wrap' }}>
                        {facility.bedsAvailable !== null && facility.bedsTotal !== null ? (
                          <Tag
                            label={`${facility.bedsAvailable} of ${facility.bedsTotal} beds free`}
                            background={colors.primarySoft}
                            color={colors.primary}
                            icon="bed-outline"
                          />
                        ) : null}
                        {facility.emergencyCapacity > 0 ? (
                          <Tag label={`${facility.emergencyCapacity} emergency`} icon="alert-circle-outline" />
                        ) : null}
                      </Row>
                    </View>
                  </Row>
                  {facility.departments.length > 0 ? (
                    <Row gap={6} style={{ flexWrap: 'wrap' }}>
                      {facility.departments.slice(0, 4).map((dept) => (
                        <Tag key={dept} label={dept} />
                      ))}
                      {facility.departments.length > 4 ? (
                        <Tag label={`+${facility.departments.length - 4} more`} />
                      ) : null}
                    </Row>
                  ) : null}
                </Card>
              ))}
            </View>
          ) : null}
          <View style={styles.listHead}>
            <Text style={styles.listTitle}>
              {filteredHospitals.length} hospital{filteredHospitals.length === 1 ? '' : 's'} & clinics
            </Text>
            <Text style={styles.listHint}>Directory listing</Text>
          </View>
          {filteredHospitals.length === 0 ? (
            <EmptyState icon="business-outline" title="No matches" body="Try a different name, area or service." />
          ) : (
            filteredHospitals.map((hospital) => (
              <Card
                key={hospital.id}
                style={{ gap: 11 }}
                onPress={() => router.push(`/hospital/${hospital.id}` as never)}>
                <View style={styles.hospitalTop}>
                  <View style={[styles.hospitalIcon, { backgroundColor: `${hospital.color}14` }]}>
                    <Ionicons name="business" size={21} color={hospital.color} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {hospital.name}
                    </Text>
                    <Text style={styles.cardMeta} numberOfLines={1}>
                      {hospital.type} • {hospital.area}, {hospital.city}
                    </Text>
                    <Row gap={8}>
                      <Row gap={3}>
                        <Ionicons name="star" size={11} color={colors.gold} />
                        <Text style={styles.rating}>{hospital.rating.toFixed(1)}</Text>
                        <Text style={styles.ratingCount}>({hospital.reviews})</Text>
                      </Row>
                      <Row gap={3}>
                        <Ionicons name="navigate-outline" size={11} color={colors.inkFaint} />
                        <Text style={styles.ratingCount}>{hospital.distanceKm} km</Text>
                      </Row>
                    </Row>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
                </View>
                <Row gap={6} style={{ flexWrap: 'wrap' }}>
                  {hospital.is24h ? (
                    <Tag label="24 hours" background={colors.primarySoft} color={colors.primary} icon="time" />
                  ) : null}
                  <Tag label={`~${hospital.waitMins} min wait`} icon="hourglass-outline" />
                  <Tag label={hospital.services[0]} />
                  <Tag label={`+${hospital.services.length - 1} services`} />
                </Row>
              </Card>
            ))
          )}
        </View>
      ) : null}

      {tab === 'doctors' ? (
        <View style={{ gap: 11 }}>
          {filteredLiveClinicians.length > 0 ? (
            <View style={{ gap: 9 }}>
              <View style={styles.listHead}>
                <Text style={styles.listTitle}>Verified clinicians</Text>
                <Text style={styles.listHint}>Registered on MediLink</Text>
              </View>
              {filteredLiveClinicians.map((clinician) => (
                <Card
                  key={clinician.id}
                  style={{ gap: 8 }}
                  onPress={() => router.push(`/clinician/${clinician.id}` as never)}>
                  <Row gap={11}>
                    <Avatar name={clinician.name} color={colors.primary} size={44} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Row gap={6}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {clinician.name}
                        </Text>
                        {clinician.licenseVerified ? (
                          <Tag label="Verified" background={colors.primarySoft} color={colors.primary} icon="checkmark-circle" />
                        ) : null}
                      </Row>
                      <Text style={styles.cardMeta} numberOfLines={1}>
                        {[clinician.specialization ?? clinician.role, clinician.facilityName, clinician.city]
                          .filter(Boolean)
                          .join(' • ')}
                      </Text>
                    </View>
                  </Row>
                  {clinician.bio ? (
                    <Text style={styles.clinicianBio} numberOfLines={2}>
                      {clinician.bio}
                    </Text>
                  ) : null}
                </Card>
              ))}
            </View>
          ) : null}
          <View style={styles.listHead}>
            <Text style={styles.listTitle}>{filteredDoctors.length} clinicians available</Text>
            <Text style={styles.listHint}>Directory listing</Text>
          </View>
          {filteredDoctors.length === 0 ? (
            <EmptyState icon="medkit-outline" title="No matches" body="Try a specialty, city or language." />
          ) : (
            filteredDoctors.map((doctor) => (
              <Card
                key={doctor.id}
                style={{ gap: 11 }}
                onPress={() => router.push(`/doctor/${doctor.id}` as never)}>
                <Row gap={11} style={{ alignItems: 'flex-start' }}>
                  <Avatar name={doctor.name} color={doctor.color} size={48} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Row gap={7}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {doctor.name}
                      </Text>
                      {doctor.onlineNow ? <View style={styles.onlineDot} /> : null}
                    </Row>
                    <Text style={styles.cardMeta} numberOfLines={1}>
                      {doctor.specialty} • {doctor.years} yrs
                    </Text>
                    <Text style={styles.cardMeta} numberOfLines={1}>
                      {doctor.hospitalName}
                    </Text>
                    <Row gap={4} style={{ marginTop: 3 }}>
                      <Ionicons name="star" size={11} color={colors.gold} />
                      <Text style={styles.rating}>{doctor.rating.toFixed(1)}</Text>
                      <Text style={styles.ratingCount}>• {doctor.languages.join(' / ')}</Text>
                    </Row>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={styles.fee}>GHS {doctor.fee}</Text>
                    <Text style={styles.feeLabel}>per visit</Text>
                  </View>
                </Row>
                <View style={styles.doctorFooter}>
                  <Tag
                    label={doctor.availability}
                    background={doctor.onlineNow ? colors.primarySoft : colors.surfaceMuted}
                    color={doctor.onlineNow ? colors.primary : colors.inkSoft}
                    icon={doctor.onlineNow ? 'radio' : 'calendar-outline'}
                  />
                  <View style={{ flex: 1 }} />
                  <Button
                    label={doctor.mode === 'in-person' ? 'Book visit' : 'Consult'}
                    size="sm"
                    variant="soft"
                    full={false}
                    icon={doctor.mode === 'in-person' ? 'calendar' : 'videocam'}
                    onPress={() => router.push(`/doctor/${doctor.id}` as never)}
                  />
                </View>
              </Card>
            ))
          )}
        </View>
      ) : null}

      {tab === 'pharmacies' ? (
        <View style={{ gap: 11 }}>
          {filteredLivePharmacies.length > 0 ? (
            <View style={{ gap: 9 }}>
              <View style={styles.listHead}>
                <Text style={styles.listTitle}>Verified pharmacies</Text>
                <Text style={styles.listHint}>Live stock on MediLink</Text>
              </View>
              {filteredLivePharmacies.map((pharmacy) => (
                <Card
                  key={pharmacy.id}
                  style={{ gap: 8 }}
                  onPress={() => router.push(`/live-pharmacy/${pharmacy.id}` as never)}>
                  <Row gap={11}>
                    <IconBadge name="storefront" color={colors.primary} background={colors.primarySoft} size={44} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {pharmacy.name}
                      </Text>
                      <Text style={styles.cardMeta} numberOfLines={1}>
                        Verified pharmacy{pharmacy.city ? ` • ${pharmacy.city}` : ''}
                      </Text>
                      <Row gap={6} style={{ marginTop: 3 }}>
                        <Tag
                          label={pharmacy.stockCount > 0 ? `${pharmacy.stockCount} items in stock` : 'No stock listed'}
                          background={pharmacy.stockCount > 0 ? colors.primarySoft : colors.surfaceMuted}
                          color={pharmacy.stockCount > 0 ? colors.primary : colors.inkSoft}
                          icon="medical-outline"
                        />
                      </Row>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
                  </Row>
                </Card>
              ))}
            </View>
          ) : null}
          <View style={styles.listHead}>
            <Text style={styles.listTitle}>{filteredPharmacies.length} pharmacies</Text>
            <Text style={styles.listHint}>Directory listing</Text>
          </View>
          {filteredPharmacies.length === 0 ? (
            <EmptyState icon="storefront-outline" title="No matches" body="Try a different area or service." />
          ) : (
            filteredPharmacies.map((pharmacy) => (
              <Card
                key={pharmacy.id}
                style={{ gap: 10 }}
                onPress={() => router.push(`/pharmacy/${pharmacy.id}` as never)}>
                <Row gap={11}>
                  <IconBadge
                    name="storefront"
                    color={pharmacy.color}
                    background={`${pharmacy.color}14`}
                    size={48}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {pharmacy.name}
                    </Text>
                    <Text style={styles.cardMeta} numberOfLines={1}>
                      {pharmacy.area}, {pharmacy.city} • {pharmacy.open}
                    </Text>
                    <Row gap={8} style={{ marginTop: 3 }}>
                      <Row gap={3}>
                        <Ionicons name="star" size={11} color={colors.gold} />
                        <Text style={styles.rating}>{pharmacy.rating.toFixed(1)}</Text>
                      </Row>
                      {pharmacy.delivery ? (
                        <Tag label="Delivery" background={colors.blueSoft} color={colors.blue} icon="bicycle" />
                      ) : null}
                      {pharmacy.nhis ? (
                        <Tag label="NHIS" background={colors.primarySoft} color={colors.primary} />
                      ) : null}
                    </Row>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
                </Row>
                <Row gap={6} style={{ flexWrap: 'wrap' }}>
                  {pharmacy.services.map((service) => (
                    <Tag key={service} label={service} />
                  ))}
                </Row>
              </Card>
            ))
          )}
        </View>
      ) : null}

      {tab === 'labs' ? (
        <View style={{ gap: 11 }}>
          <View style={styles.listHead}>
            <Text style={styles.listTitle}>{filteredLabs.length} tests</Text>
            <Text style={styles.listHint}>No referral needed</Text>
          </View>
          {filteredLabs.length === 0 ? (
            <EmptyState icon="flask-outline" title="No matches" body="Try a test name or category." />
          ) : (
            filteredLabs.map((test) => (
              <Card
                key={`${test.id}-${test.lab}`}
                style={{ gap: 9 }}
                onPress={() => router.push(`/book?kind=lab&id=${test.id}` as never)}>
                <Row gap={11}>
                  <IconBadge name="flask" color={test.color} background={`${test.color}14`} size={44} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {test.name}
                    </Text>
                    <Text style={styles.cardMeta} numberOfLines={1}>
                      {test.lab} • {test.city}
                    </Text>
                    <Row gap={6} style={{ marginTop: 3, flexWrap: 'wrap' }}>
                      <Tag label={test.turnaround} icon="time-outline" />
                      {test.fasting ? (
                        <Tag label="Fasting" background={colors.goldSoft} color="#8A6317" icon="restaurant-outline" />
                      ) : null}
                      <Tag label={test.category} />
                    </Row>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Text style={styles.fee}>GHS {test.price}</Text>
                    <Ionicons name="chevron-forward" size={15} color={colors.inkFaint} />
                  </View>
                </Row>
              </Card>
            ))
          )}
          <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft, gap: 4 }}>
            <Row gap={6}>
              <Ionicons name="information-circle" size={15} color={colors.primary} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                Bring a request form if you have one
              </Text>
            </Row>
            <Text style={{ fontSize: 11.5, color: colors.inkSoft, lineHeight: 16 }}>
              A clinician can review results with you in a virtual visit — request a consultation after your sample is taken.
            </Text>
          </Card>
        </View>
      ) : null}

      <Text style={styles.footerNote}>
        Verified facilities are live accounts • directory entries are sample listings
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 8 },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    height: 32,
  },
  locationText: { fontSize: 11.5, fontWeight: '700', color: colors.ink },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  listTitle: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  listHint: { fontSize: 10.5, color: colors.inkFaint, fontWeight: '500' },
  hospitalTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  hospitalIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 14, fontWeight: '800', color: colors.ink },
  cardMeta: { fontSize: 11.5, color: colors.inkSoft },
  rating: { fontSize: 11.5, fontWeight: '700', color: colors.ink },
  ratingCount: { fontSize: 10.5, color: colors.inkFaint },
  clinicianBio: { fontSize: 11, color: colors.inkSoft, lineHeight: 15.5 },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primaryMid,
  },
  fee: { fontSize: 13.5, fontWeight: '800', color: colors.primary },
  feeLabel: { fontSize: 9.5, color: colors.inkFaint },
  doctorFooter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  footerNote: {
    fontSize: 10,
    color: colors.inkFaint,
    textAlign: 'center',
    marginTop: 2,
  },
});
