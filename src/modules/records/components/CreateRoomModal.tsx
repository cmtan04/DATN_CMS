import { PlusOutlined, UploadOutlined } from '@ant-design/icons'
import {
  Alert,
  AutoComplete,
  Button,
  Checkbox,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Spin,
  Typography,
  Upload,
} from 'antd'
import type { UploadFile } from 'antd'
import { useEffect, useRef, useState } from 'react'
import type { CreateRoomRequest, RoomType, ServiceCatalogItem } from '../api'
import { parseLocationDisplayName } from '../utils/locationAddress'
import { RoomLocationMap } from './RoomLocationMap'
import './CreateRoomModal.scss'

interface CreateRoomModalProps {
  open: boolean
  roomTypes: RoomType[]
  services: ServiceCatalogItem[]
  isLoadingOptions: boolean
  isSubmitting: boolean
  isCreatingService: boolean
  onClose: () => void
  onCreateService: (name: string) => Promise<ServiceCatalogItem>
  onSubmit: (request: CreateRoomRequest) => Promise<void>
}

interface ServiceConfigValue {
  isFree?: boolean
  price?: number
  priceUnit?: string
}

interface CreateRoomFormValues {
  name: string
  description?: string
  price: number
  priceUnit: string
  area: number
  locationTypeId: number
  fullAddress: string
  province: string
  district: string
  country: string
  region: string
  lat: number
  lng: number
  images: UploadFile[]
  serviceIds?: number[]
  serviceConfig?: Record<string, ServiceConfigValue>
}

interface SelectedPosition {
  lat: number
  lng: number
}

interface NominatimReverseResponse {
  display_name?: string
}

interface NominatimSearchItem {
  display_name?: string
  lat?: string
  lon?: string
  osm_id?: number
  place_id?: number
}

interface LocationSearchResult {
  id: string
  displayName: string
  position: SelectedPosition
}

const getUploadFileList = (event: { fileList?: UploadFile[] } | UploadFile[]) =>
  Array.isArray(event) ? event : event?.fileList

const reverseGeocodePosition = async (
  position: SelectedPosition,
  signal: AbortSignal,
): Promise<NominatimReverseResponse> => {
  const url = new URL('https://nominatim.openstreetmap.org/reverse')

  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('accept-language', 'vi')
  url.searchParams.set('layer', 'address')
  url.searchParams.set('lat', String(position.lat))
  url.searchParams.set('lon', String(position.lng))

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
    signal,
  })

  if (!response.ok) {
    throw new Error('Reverse geocoding failed.')
  }

  return response.json() as Promise<NominatimReverseResponse>
}

const searchLocations = async (
  keyword: string,
  signal: AbortSignal,
): Promise<LocationSearchResult[]> => {
  const url = new URL('https://nominatim.openstreetmap.org/search')

  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('accept-language', 'vi')
  url.searchParams.set('countrycodes', 'vn')
  url.searchParams.set('limit', '8')
  url.searchParams.set('q', keyword)

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
    signal,
  })

  if (!response.ok) {
    throw new Error('Location search failed.')
  }

  const results = (await response.json()) as NominatimSearchItem[]

  return results
    .map((item, index) => {
      const lat = Number(item.lat)
      const lng = Number(item.lon)

      if (!item.display_name || Number.isNaN(lat) || Number.isNaN(lng)) {
        return undefined
      }

      return {
        id: String(item.place_id ?? item.osm_id ?? `${item.display_name}-${index}`),
        displayName: item.display_name,
        position: {
          lat,
          lng,
        },
      }
    })
    .filter((item): item is LocationSearchResult => Boolean(item))
}

export function CreateRoomModal({
  open,
  roomTypes,
  services,
  isLoadingOptions,
  isSubmitting,
  isCreatingService,
  onClose,
  onCreateService,
  onSubmit,
}: CreateRoomModalProps) {
  const [form] = Form.useForm<CreateRoomFormValues>()
  const [newServiceName, setNewServiceName] = useState('')
  const [selectedPosition, setSelectedPosition] = useState<SelectedPosition>()
  const [locationSearchKeyword, setLocationSearchKeyword] = useState('')
  const [locationSearchResults, setLocationSearchResults] = useState<LocationSearchResult[]>([])
  const [isSearchingLocation, setIsSearchingLocation] = useState(false)
  const [isResolvingAddress, setIsResolvingAddress] = useState(false)
  const [locationError, setLocationError] = useState<string>()
  const abortControllerRef = useRef<AbortController | null>(null)
  const searchAbortControllerRef = useRef<AbortController | null>(null)
  const selectedServiceIds = Form.useWatch('serviceIds', form) ?? []
  const serviceConfig = Form.useWatch('serviceConfig', form) ?? {}

  const serviceOptions = services.map((service) => ({ label: service.name, value: service.id }))
  const locationSearchOptions = locationSearchResults.map((result) => ({
    value: result.id,
    label: result.displayName,
  }))

  useEffect(() => {
    if (!open) {
      searchAbortControllerRef.current?.abort()
      setLocationSearchKeyword('')
      setLocationSearchResults([])
      setIsSearchingLocation(false)
      return
    }

    const trimmedKeyword = locationSearchKeyword.trim()

    if (trimmedKeyword.length < 3) {
      searchAbortControllerRef.current?.abort()
      setLocationSearchResults([])
      setIsSearchingLocation(false)
      return
    }

    const timeoutId = window.setTimeout(async () => {
      searchAbortControllerRef.current?.abort()
      const abortController = new AbortController()

      searchAbortControllerRef.current = abortController
      setIsSearchingLocation(true)

      try {
        const results = await searchLocations(trimmedKeyword, abortController.signal)

        setLocationSearchResults(results)
      } catch {
        if (!abortController.signal.aborted) {
          setLocationSearchResults([])
        }
      } finally {
        if (!abortController.signal.aborted) {
          setIsSearchingLocation(false)
        }
      }
    }, 450)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [locationSearchKeyword, open])

  const handleSubmit = async (values: CreateRoomFormValues) => {
    const images = (values.images ?? [])
      .map((file) => file.originFileObj)
      .filter((file): file is NonNullable<typeof file> => Boolean(file))

    await onSubmit({
      images,
      payload: {
        name: values.name,
        description: values.description,
        price: values.price,
        priceUnit: values.priceUnit,
        area: values.area,
        locationTypeId: values.locationTypeId,
        address: {
          fullAddress: values.fullAddress,
          province: values.province,
          district: values.district,
          country: values.country,
          region: values.region,
          lat: values.lat,
          lng: values.lng,
        },
        services: selectedServiceIds.map((serviceId) => {
          const config = values.serviceConfig?.[String(serviceId)]
          const isFree = config?.isFree ?? true

          return {
            serviceId,
            isFree,
            price: isFree ? undefined : config?.price,
            priceUnit: config?.priceUnit,
            isActive: true,
          }
        }),
      },
    })
    form.resetFields()
    setSelectedPosition(undefined)
    setLocationSearchKeyword('')
    setLocationSearchResults([])
    setLocationError(undefined)
    onClose()
  }

  const handleClose = () => {
    abortControllerRef.current?.abort()
    searchAbortControllerRef.current?.abort()
    setIsResolvingAddress(false)
    setIsSearchingLocation(false)
    setLocationSearchKeyword('')
    setLocationSearchResults([])
    setLocationError(undefined)
    onClose()
  }

  const handleCreateService = async () => {
    const trimmedName = newServiceName.trim()

    if (!trimmedName) {
      return
    }

    const createdService = await onCreateService(trimmedName)
    const currentServiceIds = form.getFieldValue('serviceIds') ?? []

    form.setFieldValue('serviceIds', Array.from(new Set([...currentServiceIds, createdService.id])))
    setNewServiceName('')
  }

  const handleLocationSelect = async (position: SelectedPosition) => {
    abortControllerRef.current?.abort()
    const abortController = new AbortController()

    abortControllerRef.current = abortController
    setSelectedPosition(position)
    setLocationError(undefined)
    setIsResolvingAddress(true)
    form.setFieldsValue({
      lat: position.lat,
      lng: position.lng,
    })

    try {
      const location = await reverseGeocodePosition(position, abortController.signal)

      if (!location.display_name) {
        throw new Error('Missing display name.')
      }

      form.setFieldsValue(parseLocationDisplayName(location.display_name))
    } catch {
      if (abortController.signal.aborted) {
        return
      }

      setLocationError('Khong lay duoc dia chi tu ban do. Vui long nhap dia chi thu cong.')
    } finally {
      if (!abortController.signal.aborted) {
        setIsResolvingAddress(false)
      }
    }
  }

  const handleLocationSearchSelect = (value: string) => {
    const selectedLocation = locationSearchResults.find((result) => result.id === value)

    if (!selectedLocation) {
      return
    }

    abortControllerRef.current?.abort()
    setSelectedPosition(selectedLocation.position)
    setLocationSearchKeyword(selectedLocation.displayName)
    setLocationError(undefined)
    setIsResolvingAddress(false)
    form.setFieldsValue({
      ...parseLocationDisplayName(selectedLocation.displayName),
      lat: selectedLocation.position.lat,
      lng: selectedLocation.position.lng,
    })
  }

  return (
    <Modal
      title="Them phong"
      width={960}
      open={open}
      onCancel={handleClose}
      destroyOnHidden
      footer={[
        <Button key="cancel" onClick={handleClose}>
          Huy
        </Button>,
        <Button key="submit" type="primary" loading={isSubmitting} onClick={() => form.submit()}>
          Tao phong
        </Button>,
      ]}
    >
      <Spin spinning={isLoadingOptions}>
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            country: 'Viet Nam',
            priceUnit: 'VND/thang',
            region: 'Mien Nam',
          }}
          onFinish={handleSubmit}
          disabled={isSubmitting}
        >
          <Typography.Title level={5}>Anh phong</Typography.Title>
          <Form.Item
            name="images"
            valuePropName="fileList"
            getValueFromEvent={getUploadFileList}
            rules={[{ required: true, message: 'Vui long tai len it nhat 1 anh.' }]}
          >
            <Upload
              listType="picture"
              beforeUpload={() => false}
              accept="image/jpeg,image/png,image/webp"
              maxCount={8}
              multiple
            >
              <Button icon={<UploadOutlined />}>Tai anh</Button>
            </Upload>
          </Form.Item>

          <Divider />
          <Typography.Title level={5}>Thong tin co ban</Typography.Title>
          <div className="create-room-modal__grid">
            <Form.Item name="name" label="Ten phong" rules={[{ required: true }]}>
              <Input maxLength={255} />
            </Form.Item>
            <Form.Item name="locationTypeId" label="Loai phong" rules={[{ required: true }]}>
              <Select
                options={roomTypes.map((type) => ({
                  value: type.id,
                  label: type.name,
                }))}
              />
            </Form.Item>
            <Form.Item name="price" label="Gia" rules={[{ required: true }]}>
              <InputNumber min={1} precision={0} className="create-room-modal__full-control" />
            </Form.Item>
            <Form.Item name="priceUnit" label="Don vi gia" rules={[{ required: true }]}>
              <Input maxLength={50} />
            </Form.Item>
            <Form.Item name="area" label="Dien tich (m2)" rules={[{ required: true }]}>
              <InputNumber min={1} precision={0} className="create-room-modal__full-control" />
            </Form.Item>
          </div>
          <Form.Item name="description" label="Mo ta">
            <Input.TextArea rows={3} maxLength={2000} showCount />
          </Form.Item>

          <Divider />
          <Typography.Title level={5}>Dia chi</Typography.Title>
          <div className="create-room-modal__location">
            <div className="create-room-modal__map-panel">
              <AutoComplete
                allowClear
                className="create-room-modal__location-search"
                disabled={isSubmitting}
                filterOption={false}
                notFoundContent={isSearchingLocation ? 'Dang tim...' : null}
                options={locationSearchOptions}
                placeholder="Tim dia chi tren ban do"
                value={locationSearchKeyword}
                onChange={setLocationSearchKeyword}
                onSelect={handleLocationSearchSelect}
              />
              <RoomLocationMap
                open={open}
                disabled={isSubmitting}
                position={selectedPosition}
                onSelect={handleLocationSelect}
              />
            </div>
            <Spin spinning={isResolvingAddress}>
              <Form.Item
                name="fullAddress"
                label="Dia chi day du"
                rules={[{ required: true }]}
              >
                <Input maxLength={255} />
              </Form.Item>
              <div className="create-room-modal__grid">
                <Form.Item name="province" label="Tinh/Thanh" rules={[{ required: true }]}>
                  <Input maxLength={255} />
                </Form.Item>
                <Form.Item name="district" label="Phuong/Xa" rules={[{ required: true }]}>
                  <Input maxLength={255} />
                </Form.Item>
                <Form.Item name="country" label="Quoc gia" rules={[{ required: true }]}>
                  <Input maxLength={255} />
                </Form.Item>
                <Form.Item name="region" label="Khu vuc" rules={[{ required: true }]}>
                  <Input maxLength={255} />
                </Form.Item>
              </div>
              <Form.Item
                name="lat"
                hidden
                rules={[{ required: true, message: 'Vui long chon vi tri tren ban do.' }]}
              >
                <InputNumber />
              </Form.Item>
              <Form.Item
                name="lng"
                hidden
                rules={[{ required: true, message: 'Vui long chon vi tri tren ban do.' }]}
              >
                <InputNumber />
              </Form.Item>
              {locationError ? (
                <Alert type="warning" message={locationError} showIcon />
              ) : null}
            </Spin>
          </div>

          <Divider />
          <Typography.Title level={5}>Dich vu</Typography.Title>
          <Space.Compact className="create-room-modal__service-create">
            <Input
              value={newServiceName}
              onChange={(event) => setNewServiceName(event.target.value)}
              placeholder="Ten dich vu moi"
              maxLength={255}
            />
            <Button
              icon={<PlusOutlined />}
              loading={isCreatingService}
              onClick={handleCreateService}
            >
              Tao dich vu
            </Button>
          </Space.Compact>
          <Form.Item name="serviceIds" label="Chon dich vu">
            <Select mode="multiple" options={serviceOptions} />
          </Form.Item>
          <Space direction="vertical" className="create-room-modal__service-list">
            {selectedServiceIds.map((serviceId) => {
              const service = services.find((item) => item.id === serviceId)
              const config = serviceConfig[String(serviceId)]
              const isFree = config?.isFree ?? true

              return (
                <div key={serviceId} className="create-room-modal__service-row">
                  <Typography.Text strong>{service?.name ?? `#${serviceId}`}</Typography.Text>
                  <Form.Item
                    name={['serviceConfig', String(serviceId), 'isFree']}
                    valuePropName="checked"
                    initialValue
                  >
                    <Checkbox>Mien phi</Checkbox>
                  </Form.Item>
                  <Form.Item
                    name={['serviceConfig', String(serviceId), 'price']}
                    rules={isFree ? undefined : [{ required: true, message: 'Nhap gia dich vu.' }]}
                  >
                    <InputNumber min={1} precision={0} disabled={isFree} placeholder="Gia" />
                  </Form.Item>
                  <Form.Item name={['serviceConfig', String(serviceId), 'priceUnit']}>
                    <Input maxLength={50} placeholder="Don vi" disabled={isFree} />
                  </Form.Item>
                </div>
              )
            })}
          </Space>
        </Form>
      </Spin>
    </Modal>
  )
}
